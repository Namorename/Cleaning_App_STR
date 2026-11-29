// Rehearsal of the rollout of the cases of «Качество объектов» and of the review-to-cleaning links
// (docs/rollout/property-cases-1128.md) and of their rollbacks, on a throwaway database inside the
// local Supabase container (docs/rollout/rehearsal-db-1030.mjs): the stand's own database is never
// written.
//
//   node docs/rollout/rehearsal-property-cases-1128.mjs
//
// 1. A database at the cloud's head (20261126160000): its shape is «before».
// 2. 20261128120000 as db push applies it: «after_links»; then 20261128130000: «after»; then
//    20261129120000 (the sources, the portfolio's theme, API v1): «after_sources»
//    (docs/rollout/property_cases_shape_expected.json, built from the files: --capture writes it).
// 3. The one-off start of the cases, then a second start: refused.
// 4. The rollbacks in reverse: the links' one refuses while the cases are there, the cases' one
//    while the sources are; the sources' («after» again), the start's, the cases' («after_links»
//    again), the links' («before» again, purge b052eb13 = the cloud's); each a second time says
//    there is nothing to roll back. The company's rows are untouched.
// 5. The three migrations again: «after_sources» again.
// 6. Every SQL suite against that database — every migration of the tree.
// The database is dropped at the end. Exit code 0 is GREEN.
//
//   node docs/rollout/rehearsal-property-cases-1128.mjs --capture   — writes the expected shapes

import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const DB = 'rehearsal_c1128';
const TOOL = 'docs/rollout/rehearsal-db-1030.mjs';
const SHAPE = 'docs/rollout/property_cases_shape.sql';
const EXPECTED_FILE = 'docs/rollout/property_cases_shape_expected.json';
const CAPTURE = process.argv.includes('--capture');
const EXPECTED = CAPTURE ? {} : JSON.parse(readFileSync(EXPECTED_FILE, 'utf8'));
const LINKS = { version: '20261128120000', name: 'review_cleaning_links' };
const CASES = { version: '20261128130000', name: 'property_cases' };
const SOURCES = { version: '20261129120000', name: 'property_case_sources' };
const START = 'docs/one-off-writes/property-cases-backfill.sql';
const START_UNDO = 'docs/one-off-writes/property-cases-backfill-rollback.sql';
const CASES_UNDO = 'docs/one-off-writes/property-cases-rollback.sql';
const LINKS_UNDO = 'docs/one-off-writes/review-cleaning-links-rollback.sql';
const SOURCES_UNDO = 'docs/one-off-writes/property-case-sources-rollback.sql';
let FIELDS = Object.keys(EXPECTED.before ?? {});

const projectId = readFileSync('supabase/config.toml', 'utf8').match(
  /^project_id\s*=\s*"([^"]+)"/m,
);
const CONTAINER = `supabase_db_${projectId[1]}`;

let red = 0;
const say = (ok, what) => {
  if (!ok) red += 1;
  process.stdout.write(`${ok ? 'ok  ' : 'RED '} ${what}\n`);
};

function tool(...args) {
  const res = spawnSync('node', [TOOL, ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (res.status !== 0) {
    process.stdout.write(`${res.stdout}${res.stderr}`);
    throw new Error(`${TOOL} ${args.join(' ')} failed`);
  }
  return res.stdout;
}

function psql(sql) {
  const res = spawnSync(
    'docker',
    ['exec', '-i', CONTAINER, 'psql', '-U', 'postgres', '-d', DB, '-v', 'ON_ERROR_STOP=1', '-q', '-X', '-A', '-t'],
    { input: sql, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 },
  );
  return { ok: res.status === 0, out: res.stdout ?? '', err: res.stderr ?? '' };
}

function must(label, sql) {
  const res = psql(sql);
  if (!res.ok) {
    process.stdout.write(`${res.out}${res.err}`);
    throw new Error(`FAILED: ${label}`);
  }
  return res.out.trim();
}

const shape = () => JSON.parse(must('shape', readFileSync(SHAPE, 'utf8')));
const differing = (left, right) =>
  FIELDS.filter((key) => JSON.stringify(left?.[key]) !== JSON.stringify(right?.[key]));
const same = (left, right) => differing(left, right).length === 0;
const sayShape = (got, want, what) => say(same(got, want), `${what} ${differing(got, want).join(', ')}`);

const pushOf = ({ version, name }) =>
  `${readFileSync(`supabase/migrations/${version}_${name}.sql`, 'utf8')}\n` +
  `insert into supabase_migrations.schema_migrations (version, name) values ('${version}', '${name}');`;
const undoOf = (file, { version }) =>
  `${readFileSync(file, 'utf8')}\n` +
  `delete from supabase_migrations.schema_migrations where version = '${version}';`;

const COMPANY = `select json_build_object(
  'hosts', (select count(*) from public.hosts),
  'problems', (select count(*) from public.problems),
  'guest_signals', (select count(*) from public.guest_signals),
  'purge_job', (select count(*) from cron.job where jobname = 'purge-guest-data'))::text;`;

try {
  // ---------- 1. the cloud's head ----------
  tool(DB, 'drop');
  tool(DB, 'create', '--until', '20261126160000');
  const before = shape();
  if (CAPTURE) {
    EXPECTED.before = before;
    FIELDS = Object.keys(before);
  }
  sayShape(before, EXPECTED.before, "before = the cloud's head");
  const company = must('company', COMPANY);

  // ---------- 2. the three migrations, one by one ----------
  must('push links', pushOf(LINKS));
  if (CAPTURE) EXPECTED.after_links = shape();
  sayShape(shape(), EXPECTED.after_links, 'links pushed = after_links');
  must('push cases', pushOf(CASES));
  const after = shape();
  if (CAPTURE) EXPECTED.after = after;
  sayShape(after, EXPECTED.after, 'cases pushed = after');
  must('push sources', pushOf(SOURCES));
  const afterSources = shape();
  if (CAPTURE) {
    EXPECTED.after_sources = afterSources;
    writeFileSync(EXPECTED_FILE, `${JSON.stringify(EXPECTED, null, 2)}\n`);
    process.stdout.write(`wrote ${EXPECTED_FILE}\n`);
  }
  sayShape(afterSources, EXPECTED.after_sources, "sources pushed = the stand's shape");
  say(
    must('dormant', 'select count(*) from public.hosts where property_cases_since is not null;') === '0',
    'pushed and dormant: no company has started',
  );

  // ---------- 3. the start ----------
  const started = JSON.parse(must('start', readFileSync(START, 'utf8')));
  say(started.backfill === true && typeof started.since === 'string', `the start loads: ${JSON.stringify(started)}`);
  const second = psql(readFileSync(START, 'utf8'));
  say(!second.ok && /started already/.test(second.err), 'a second start is refused');

  // ---------- 4. the rollbacks, in reverse ----------
  const early = psql(undoOf(LINKS_UNDO, LINKS));
  say(!early.ok && /Roll back 20261128130000 first/.test(early.err), "the links' rollback waits for the cases'");
  const casesEarly = psql(undoOf(CASES_UNDO, CASES));
  say(
    !casesEarly.ok && /Roll back 20261129120000 first/.test(casesEarly.err),
    "the cases' rollback waits for the sources'",
  );
  must('undo sources', undoOf(SOURCES_UNDO, SOURCES));
  sayShape(shape(), after, 'sources rolled back = after (the bodies of 20261128130000 again)');
  const sourcesAgain = psql(undoOf(SOURCES_UNDO, SOURCES));
  say(
    !sourcesAgain.ok && /nothing to roll back/.test(sourcesAgain.err),
    'a second rollback of the sources: nothing to roll back',
  );
  must('undo start', readFileSync(START_UNDO, 'utf8'));
  say(
    must('not started', 'select count(*) from public.hosts where property_cases_since is not null;') === '0',
    "the start's rollback: the company has not started again",
  );
  must('undo cases', undoOf(CASES_UNDO, CASES));
  sayShape(shape(), EXPECTED.after_links, "cases rolled back = after_links");
  const casesAgain = psql(undoOf(CASES_UNDO, CASES));
  say(!casesAgain.ok && /nothing to roll back/.test(casesAgain.err), 'a second rollback of the cases: nothing to roll back');
  must('undo links', undoOf(LINKS_UNDO, LINKS));
  const undone = shape();
  sayShape(undone, before, 'links rolled back = before (purge b052eb13, the cloud\'s body)');
  const linksAgain = psql(undoOf(LINKS_UNDO, LINKS));
  say(!linksAgain.ok && /nothing to roll back/.test(linksAgain.err), 'a second rollback of the links: nothing to roll back');
  say(must('company', COMPANY) === company, "the company's rows are untouched");

  // ---------- 5. the migrations again ----------
  must('push links again', pushOf(LINKS));
  must('push cases again', pushOf(CASES));
  must('push sources again', pushOf(SOURCES));
  sayShape(shape(), afterSources, 'pushed again = the first push');

  // ---------- 6. every suite ----------
  const suites = spawnSync('node', [TOOL, DB, 'suites'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const last = (suites.stdout ?? '').trim().split('\n').at(-1) ?? '';
  for (const line of (suites.stdout ?? '').split('\n').filter((l) => l.startsWith('RED'))) {
    process.stdout.write(`${line}\n`);
  }
  say(suites.status === 0, `all SQL suites on every migration: ${last}`);
} finally {
  tool(DB, 'drop');
}

process.stdout.write(red === 0 ? 'GREEN\n' : `RED: ${red}\n`);
process.exit(red === 0 ? 0 : 1);
