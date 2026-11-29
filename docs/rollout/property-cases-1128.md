# Выкат: случаи «Качества объектов» и связка «отзыв → уборка» (CORE), этап 1

Правила и устройство — `docs/property-cases.md`. Промпты владельца 28.11 и 29.11.2026 (доработка:
источники, приоритет, подсказки, API v1 и MCP): работа только локально, выкат **подготовлен, но не
выполнен**. Ни миграций, ни функций, ни `main`, ни OTA, ни записей в облако не было. Каждый шаг
ниже — только по слову владельца. Предлагаемые слова:
- «выкатывай случаи» — шаги 1–5 (три миграции, функции `api` и `mcp`, панель);
- «запускай случаи» — шаг 6 (загрузка случаев);
- «связка отзывов» — шаг 7 (разовая связка отзывов с уборками).

Ветка `property-cases-1128` (локально, не запушена), от `main` 1b30a92.

## Что выкатывается

| Часть | Что |
|---|---|
| База, миграция 1 | `20261128120000_review_cleaning_links`: таблица `review_cleaning_links` (RLS: менеджеры и администраторы), триггер на `guest_signals` (связка при приёме отзыва), `link_review_cleaning`, `refresh_review_cleaning_links`, `review_score_is_bad`; `raw.purge_guest_data()` удаляет связки старше 12 месяцев |
| База, миграция 2 | `20261128130000_property_cases`: три таблицы случаев (RLS: офис), четыре перечисления, `hosts.property_cases_since`, функции правил, переходов и чтения, четыре RPC офиса, четыре триггера, ночное задание `refresh-property-cases` в 06:55 UTC. **Спит**, пока у компании нет дня старта |
| База, миграция 3 | `20261129120000_property_case_sources`: источники темы и случая, тема по портфелю и приоритет (`quality_priority_weights`, `quality_theme_priority`), обзор случаев, задание из случая, два права API (`quality:read`, `quality:decide`) и девять функций `api_v1_*`. Заменены, отвечая больше и ничего не убирая: `property_case_row`, `property_case_detail`. Таблиц, колонок, политик и прав на таблицы не меняет |
| Панель | блок «Случаи», состояния случаев в темах, страница `/quality/cases/<id>`; подсказки; «Показать» вместо «Только новое»; источники; страницы `/quality/themes/<тема>` и `/quality/<объект>/themes/<тема>`; план и «Создать задание» в случае |
| Функции | `api` и `mcp` (новые маршруты `routes.ts`, конфликты случаев в `problem.ts`; `mcp` бандлит обработчик `api` и новый каталог `catalog.ts`) — передеплой обеих |
| Телефон | нет: код телефона не менялся, новые ключи локалей только у панели. OTA не нужен |

Только добавления. Старые телефоны и прод-панель ничего из нового не читают; ни одна существующая
колонка или сигнатура не изменилась (две функции миграции 3 отвечают теми же ключами и новыми).
После миграции 2 и до шага 6 триггеры и ночь — пустой выход; функции миграции 3 читают случаи и
отвечают пустыми списками, пока случаев нет.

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

Вторую и третью миграции на это время вынести из каталога (сухой прогон назвал бы все три):

```bash
mkdir -p ../parked-1128 && mv supabase/migrations/20261128130000_property_cases.sql \
  supabase/migrations/20261129120000_property_case_sources.sql ../parked-1128/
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

### 3. Миграция 3 под заставой

```bash
mv ../parked-1128/20261129120000_property_case_sources.sql supabase/migrations/ && git status --short supabase/migrations
HEAD_WANT=20261128130000
LIST_WANT="20261129120000_property_case_sources.sql"
SHA_WANT=ccf9f1e400ab8348cb6350608d000b348bee56ee9bc4ea9d1fec31018f63e9f7
# та же застава, что в шаге 1, с этими HEAD_WANT, LIST_WANT, SHA_WANT и файлом 20261129120000_property_case_sources.sql
```

Пробы: `property_cases_shape.sql` = `after_sources` (функции миграции 3 с теми же md5, у
`authenticated` — только четыре функции панели, `api_v1_*` — ни `anon`, ни `authenticated`, ни
PUBLIC; права `quality:decide write true`, `quality:read read false`); `migration list --linked` =
репозиторий. Старый код (прод-панель, функции `api` и `mcp` до шага 4) новых функций не зовёт.

### 4. Функции `api` и `mcp`

Только после шага 3 (новые маршруты зовут функции миграции 3). Обе сразу: `mcp` бандлит обработчик
`api` и каталог инструментов.

```bash
npx supabase functions deploy api mcp --project-ref <ref>
```

Проба: `GET /v1/me` ключом владельца — 200; `GET /v1/cases?limit=1` ключом «Только чтение» — 200,
`data` пусто до шага 6; в коннекторе Claude — инструменты `list_cases`, `get_case`,
`list_case_sources`, `list_quality_themes`, `list_quality_sources` (и четыре записи у ключа
«Оператор»).

### 5. Панель: `main` fast-forward

Только после шагов 2–3 (панель зовёт RPC миграций 2 и 3). `git switch main && git merge --ff-only
property-cases-1128 && git push`. Vercel сам выкатывает прод: дождаться Ready, `/login` 200,
`/quality` 307 на вход. До шага 6 блок «Случаи» говорит «Случаи ещё не запущены», темы и плитки
показывают прежние состояния тем, фильтр «Показать» читает их же; источники и темы портфеля
работают сразу.

OTA не нужен (телефон не менялся).

### 6. Загрузка случаев (слово «запускай случаи»)

```bash
npx supabase db query --linked -f docs/one-off-writes/property-cases-backfill.sql
```

Ответ: `keys`, `by_state`, `failed` = 0. На копии облака 29.11: 699 ключей, Новый 152, В работе 36,
На проверке 103, Решён 39, Вернулся 15 (до связки и первой ночи). Повторный запуск отказывает.
Push нет. Затем `property_cases_postpush.sql` (`cases_by_state`) и сверка
`docs/rollout/property_cases_reconcile.sql` — матрица должна быть близка к `docs/property-cases.md` §9.

### 7. Связка отзывов с уборками (слово «связка отзывов»)

Только после шага 6 (порядок владельца: сначала случаи, потом связки). Файлы с id — вне репозитория,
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
| Связка (шаг 7) | `review-cleaning-links-backfill-rollback.sql` с `linked_at` из ответа шага 7 |
| Загрузка (шаг 6) | `property-cases-backfill-rollback.sql`: случаи компании и день старта стираются; решения офиса по случаям теряются — прочитать их до отката |
| Панель (шаг 5) | `git revert` коммитов ветки в `main` или сделать текущим в Vercel прежний прод-деплой |
| Функции (шаг 4) | `api` и `mcp` из прежнего `main` (`git checkout <прежний main> -- supabase/functions packages/shared/src/api`, затем `npx supabase functions deploy api mcp`, вернуть дерево) |
| Миграция 3 | после отката панели и функций: `property-case-sources-rollback.sql` (одним `db query --linked`: снимает два права с ключей и из реестра, удаляет 33 функции миграции, возвращает тела `property_case_row` и `property_case_detail` из миграции 2), затем `npx supabase migration repair --status reverted 20261129120000 --linked` |
| Миграция 2 | только после миграции 3 (иначе файл сам откажет): `property-cases-rollback.sql`, затем `npx supabase migration repair --status reverted 20261128130000 --linked` |
| Миграция 1 | только после миграции 2 (иначе файл сам откажет): `review-cleaning-links-rollback.sql` — возвращает тело `raw.purge_guest_data()` с md5 `b052eb13`, удаляет триггер, функции, таблицу и перечисление; затем `migration repair --status reverted 20261128120000 --linked` |

Все откаты — одна команда `npx supabase db query --linked -f <файл>`, по слову владельца, не в окне
03:00–04:40 UTC. Задачи, отзывы, чаты и планы откаты не трогают: случай только указывает на них.

## Отпечатки

| Файл | sha256 |
|---|---|
| `20261128120000_review_cleaning_links.sql` | `67003d93f8ab64572a5206c0e6fcb4a64ead563654495f594e0c67f879fd4cdf` |
| `20261128130000_property_cases.sql` | `da92d801a21e7f642af4792593de0ede33c8c2aa0da616693f639649b1c129dd` |
| `20261129120000_property_case_sources.sql` | `ccf9f1e400ab8348cb6350608d000b348bee56ee9bc4ea9d1fec31018f63e9f7` |

Ожидаемые md5 функций, права, триггеры и задание — `property_cases_shape_expected.json` (`after_links`,
`after`, `after_sources`), собраны с временной базы из файлов; локальный стенд даёт ту же форму.

## Репетиция

`node docs/rollout/rehearsal-property-cases-1128.mjs` — временная база у головы облака:
форма «до» → миграция 1 (`after_links`) → миграция 2 (`after`) → миграция 3 (`after_sources`) →
старт и отказ второго старта → откат связки отказывает, пока есть случаи, откат случаев — пока есть
миграция 3 → откат миграции 3 (`after`: тела миграции 2 снова), старта, случаев (`after_links`),
связки («до», чистка `b052eb13`) → второй откат каждой — «нечего откатывать» → строки компании
целы → три миграции снова (`after_sources`) → все SQL-наборы на всех миграциях. Итог — раздел «Проверки».

## Проверки до выката

**Доработка 29.11 (миграция 3, API v1, MCP, панель)** — на финальном коде ветки:

- **SQL:** репетиция — GREEN, 80 наборов, 4113 проверок на всех миграциях (откат миграции 3
  возвращает форму `after`). Новый набор `property_case_sources.sql` — 78 проверок: формула
  приоритета, источники и правила счёта, месяц у отзыва, слой и город строки, чаты вкл./выкл., окно
  14 дней, чужая компания, отказ горничной, ресепшн без уборки перед заездом, факты и обзор случаев,
  тема портфеля (закрытый критический случай не добавляет критичности), задание из случая, права
  API, ключ с объектами, нет текстов гостя и id отзыва в ленте API, решения, идемпотентность,
  конфликты, матрица прав. `api_v1.sql` — пресеты с `quality:*` и список функций service_role.
  Плавающий `task_generation.sql` «the cancelled task stays as history» (порядок по одинаковому
  `created_at` в одной транзакции) упал в одном прогоне из трёх; ветка его не трогает.
- **Форма:** временная база из файлов = локальный стенд (`after_sources`); облако = `before`
  (прочитано 29.11 ролью чтения).
- **API:** контрактный тест и MCP (deno) — 96; все функции — 743; стенд по HTTP
  (`scripts/api-stand-server.ts contract`) — 59/59 ответов по спецификации, включая ленту случая
  без id отзыва и дня заезда; `api:lint` чисто.
- **Панель:** `tsc` 0, `eslint` 0, vitest 239 файлов / 3572 теста (паритет API, подсказка:
  наведение, фокус, касание, Escape, прокрутка; подписи на трёх языках).
- **Телефон:** jest 240 наборов / 4188 тестов; после последних ключей локалей — i18n 60.
- **Скрипты:** 70.
- **Обзоры:** независимые агенты по очереди. Сервер и API: CRITICAL — лента случая в API отдавала
  id отзыва и неделю заезда (белый список `api_quality_event_params`); HIGH — ресепшн видела
  уборку перед заездом через источники (только менеджерам); MEDIUM — повторный расчёт строки
  случая, категория молча меняла название и срочность задания (поля показаны, не спрашиваются). Панель:
  HIGH — число блока города открывало год всех городов (окно и город в ссылке); MEDIUM — «за 29
  дн.» от первого числа месяца, исполнитель отменённого задания, день вместо месяца в ленте, вкладка
  «Уборок», подсказка (Escape, наведение на окно, прокрутка), «зависшие» без старта, числа слоёв
  открывали лишнее. Всё исправлено и покрыто тестами.

**Этап 1 (28–29.11)** — на коде того дня:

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
