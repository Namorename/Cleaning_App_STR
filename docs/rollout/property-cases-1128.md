# Выкат: случаи «Качества объектов» и связка «отзыв → уборка» (CORE), этап 1

Правила и устройство — `docs/property-cases.md`. Промпт владельца 28.11.2026: работа только локально,
выкат **подготовлен, но не выполнен**. Ни миграций, ни функций, ни `main`, ни OTA, ни записей в
облако не было. Каждый шаг ниже — только по слову владельца. Предлагаемые слова:
- «выкатывай случаи» — шаги 1–4 (миграции и панель);
- «запускай случаи» — шаг 5 (загрузка случаев);
- «связка отзывов» — шаг 6 (разовая связка отзывов с уборками).

Ветка `property-cases-1128` (локально, не запушена), от `main` 1b30a92.

## Что выкатывается

| Часть | Что |
|---|---|
| База, миграция 1 | `20261128120000_review_cleaning_links`: таблица `review_cleaning_links` (RLS: менеджеры и администраторы), триггер на `guest_signals` (связка при приёме отзыва), `link_review_cleaning`, `refresh_review_cleaning_links`, `review_score_is_bad`; `raw.purge_guest_data()` удаляет связки старше 12 месяцев |
| База, миграция 2 | `20261128130000_property_cases`: три таблицы случаев (RLS: офис), четыре перечисления, `hosts.property_cases_since`, функции правил, переходов и чтения, четыре RPC офиса, четыре триггера, ночное задание `refresh-property-cases` в 06:55 UTC. **Спит**, пока у компании нет дня старта |
| Панель | блок «Случаи» и состояния случаев в темах карточки объекта, страница `/quality/cases/<id>` |
| Функции | нет: `supabase/functions` не менялись, `openapi.v1.json` и каталог MCP после `npm run api:docs` те же |
| Телефон | нет: код телефона не менялся, новые ключи локалей только у панели. OTA не нужен |

Только добавления. Старые телефоны и прод-панель ничего из нового не читают; ни одна существующая
колонка или сигнатура не изменилась. После миграции 2 и до шага 5 триггеры и ночь — пустой выход.

## Когда

Не в окне 03:00–04:40 UTC. Лучше и не в 06:35–07:10 UTC: в 06:40 идёт `refresh-property-quality`,
в 06:55 — ночь случаев.

## Порядок и заставы

### 0. Чтение состояния (без вопросов: роль только для чтения)

```bash
node scripts/cloud-read.mjs docs/rollout/property_cases_shape.sql
```

Ожидается `before` из `docs/rollout/property_cases_shape_expected.json`: голова `20261126160000`,
`purge` = `b052eb13`, остальные поля пусты (прочитано 29.11.2026 — совпало). Голова другая —
остановиться и разобраться.

### 1. Миграция 1 под заставой

Вторую миграцию на это время вынести из каталога (сухой прогон назвал бы обе):

```bash
mkdir -p ../parked-1128 && mv supabase/migrations/20261128130000_property_cases.sql ../parked-1128/
HEAD_WANT=20261126160000
LIST_WANT="20261128120000_review_cleaning_links.sql"
SHA_WANT=67003d93f8ab64572a5206c0e6fcb4a64ead563654495f594e0c67f879fd4cdf
[ "$(sha256sum supabase/migrations/20261128120000_review_cleaning_links.sql | cut -d' ' -f1)" = "$SHA_WANT" ] &&
[ "$(node scripts/cloud-read.mjs docs/rollout/remote_head.sql |
     node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write(String(JSON.parse(s)[0].head))}catch{}})")" = "$HEAD_WANT" ] &&
[ "$(npx supabase db push --linked --skip-vault --dry-run --output-format json |
     node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write(JSON.parse(s).migrations.join(' '))}catch{}})")" = "$LIST_WANT" ] &&
npx supabase db push --linked --skip-vault
```

Проба: `property_cases_shape.sql` = `after_links`. С этого момента новые отзывы связываются с
уборкой при приёме.

### 2. Миграция 2 под заставой

```bash
mv ../parked-1128/20261128130000_property_cases.sql supabase/migrations/ && git status --short supabase/migrations
HEAD_WANT=20261128120000
LIST_WANT="20261128130000_property_cases.sql"
SHA_WANT=da92d801a21e7f642af4792593de0ede33c8c2aa0da616693f639649b1c129dd
# та же застава, что в шаге 1, с этими HEAD_WANT, LIST_WANT, SHA_WANT и файлом 20261128130000_property_cases.sql
```

`git status` по каталогу после возврата — пусто (файл тот же, что в коммите).

Пробы:
- `property_cases_shape.sql` = `after` (функции с теми же md5, права: у `authenticated` только
  `SELECT` на четыре таблицы и `EXECUTE` на четыре RPC и шесть чистых помощников, у `anon` и
  PUBLIC — ничего; пять триггеров; задание `refresh-property-cases 55 6 * * *`);
- `node scripts/cloud-read.mjs docs/rollout/property_cases_postpush.sql`: `dormant.started` 0,
  `cases` 0;
- `npx supabase migration list --linked` = репозиторий.

### 3. Функции — нет

### 4. Панель: `main` fast-forward

Только после шага 2 (панель зовёт RPC миграции 2). `git switch main && git merge --ff-only
property-cases-1128 && git push`. Vercel сам выкатывает прод: дождаться Ready, `/login` 200,
`/quality` 307 на вход. До шага 5 блок «Случаи» говорит «Случаи ещё не запущены», темы показывают
прежние ярлыки.

OTA не нужен (телефон не менялся).

### 5. Загрузка случаев (слово «запускай случаи»)

```bash
npx supabase db query --linked -f docs/one-off-writes/property-cases-backfill.sql
```

Ответ: `keys`, `by_state`, `failed` = 0. На копии облака 29.11: 699 ключей, Новый 152, В работе 36,
На проверке 103, Решён 39, Вернулся 15 (до связки и первой ночи). Повторный запуск отказывает.
Push нет. Затем `property_cases_postpush.sql` (`cases_by_state`) и сверка
`docs/rollout/property_cases_reconcile.sql` — матрица должна быть близка к `docs/property-cases.md` §9.

### 6. Связка отзывов с уборками (слово «связка отзывов»)

Только после шага 5 (порядок владельца: сначала случаи, потом связки). Файлы с id — вне репозитория,
удаляются после.

```bash
OUT=<папка вне репозитория>
# 1) отзывы из Hostaway, только GET; страницы по 500 с паузой 2,5 с
node scripts/hostaway-get.mjs "reviews?type=guest-to-host&submittedAtStart=2026-10-15&sortBy=submittedAt&sortOrder=asc&limit=500&offset=0" \
  | node docs/one-off-writes/review-cleaning-links-backfill.mjs derive "$OUT/reviews.ndjson"
# 2) наши отзывы-кандидаты (чтение)
node scripts/cloud-read.mjs docs/rollout/property_cases_link_candidates.sql > "$OUT/candidates.json"
# 3) пары «одна к одной» → один SELECT
node docs/one-off-writes/review-cleaning-links-backfill.mjs sql "$OUT/reviews.ndjson" "$OUT/candidates.json" "$OUT/links.sql"
# 4) запись (слово владельца)
npx supabase db query --linked -f "$OUT/links.sql"   # записать linked_at из ответа
# 5)
rm -rf "$OUT"
```

На копии 29.11: 494 отзыва, 589 наших, пар 360; `found` 199, `not_closed` 107, `not_found` 47, без
брони 7. Ночь после связки добавит возвраты по оценкам «плохо» (на копии — 11).

## Откат (обратный порядок)

| Что откатить | Как |
|---|---|
| Связка (шаг 6) | `review-cleaning-links-backfill-rollback.sql` с `linked_at` из ответа шага 6 |
| Загрузка (шаг 5) | `property-cases-backfill-rollback.sql`: случаи компании и день старта стираются; решения офиса по случаям теряются — прочитать их до отката |
| Панель (шаг 4) | `git revert` коммитов ветки в `main` или сделать текущим в Vercel прежний прод-деплой |
| Миграция 2 | после отката панели: `property-cases-rollback.sql`, затем `npx supabase migration repair --status reverted 20261128130000 --linked` |
| Миграция 1 | только после миграции 2 (иначе файл сам откажет): `review-cleaning-links-rollback.sql` — возвращает тело `raw.purge_guest_data()` с md5 `b052eb13`, удаляет триггер, функции, таблицу и перечисление; затем `migration repair --status reverted 20261128120000 --linked` |

Все откаты — одна команда `npx supabase db query --linked -f <файл>`, по слову владельца, не в окне
03:00–04:40 UTC. Задачи, отзывы, чаты и планы откаты не трогают: случай только указывает на них.

## Отпечатки

| Файл | sha256 |
|---|---|
| `20261128120000_review_cleaning_links.sql` | `67003d93f8ab64572a5206c0e6fcb4a64ead563654495f594e0c67f879fd4cdf` |
| `20261128130000_property_cases.sql` | `da92d801a21e7f642af4792593de0ede33c8c2aa0da616693f639649b1c129dd` |

Ожидаемые md5 функций, права, триггеры и задание — `property_cases_shape_expected.json` (`after_links`,
`after`), собраны с временной базы из файлов; локальный стенд даёт ту же форму.

## Репетиция

`node docs/rollout/rehearsal-property-cases-1128.mjs` — временная база у головы облака:
форма «до» → миграция 1 (`after_links`) → миграция 2 (`after`) → старт и отказ второго старта →
откат связки отказывает, пока есть случаи → откат старта, случаев (`after_links`), связки («до»,
чистка `b052eb13`) → второй откат каждой — «нечего откатывать» → строки компании целы → обе
миграции снова (`after`) → все SQL-наборы на всех миграциях. Итог — раздел «Проверки».

## Проверки до выката

Всё 29.11.2026, на финальном коде ветки:

- **SQL:** репетиция `rehearsal-property-cases-1128.mjs` — GREEN, 79 наборов, 4035 проверок на всех
  миграциях. Новый набор `property_cases.sql` — 71 проверка:
  - правила и сроки, каждый переход, открытие по каждому правилу, широкие темы;
  - возвраты, «Решён» вручную и возврат после него;
  - ручные решения и права; связь и отвязка руками сильнее ночи; повторная отвязка без второй строки;
  - зависшие и момент загрузки, дата пересмотра;
  - идемпотентность ночи, отметка загрузки, ошибка одного случая не роняет ночь;
  - старт и отказ второго старта, задание ночи, ожидание блокировки.

  Новый набор `review_cleaning_links.sql` — 18 проверок: все виды связки, отменённая уборка, бронь
  чужого дома, срез брони, связка один раз, ночь «не закрыта → найдена», права, ретеншн 12 месяцев.
  Дополнены `table_grants.sql`, `retention_keeps_work.sql` (+3 таблицы) и `guest_data_retention.sql`
  (ключ связок в ответе чистки).
- **Форма:** временная база из файлов = локальный стенд (функции, права, триггеры, задание); облако =
  `before` (прочитано 29.11).
- **Панель:** `tsc` 0, `eslint` 0, vitest 235 файлов / 3510 тестов (в том числе паритет API);
  `next build` успешно.
- **Телефон:** jest 240 наборов / 4188 тестов. В одном прогоне из двух упал плавающий
  `problems/schema.test.ts` «queueProblems … by name»; отдельно он проходит, код телефона ветка не
  трогала.
- **Скрипты:** 70. **Функции (deno):** 742.
- **Обзоры:** сервер и панель — независимые агенты по очереди; CRITICAL нет. HIGH (возврат после
  ручного «Решён»; прежние ярлыки у компании без старта) и все MEDIUM исправлены и покрыты тестами.
- **Живая проверка на стенде** (локальная копия облака, `next start` :8096):
  - карточка объекта и страница случая в светлой и тёмной темах;
  - фильтр; ширина 390 px без боковой прокрутки;
  - запись и стирание комментария офиса;
  - ошибок в консоли и запросах нет.

Числа загрузки, связки и сверки — `docs/property-cases.md` §9.
