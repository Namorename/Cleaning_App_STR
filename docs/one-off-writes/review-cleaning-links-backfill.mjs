// The one-off link of reviews to the cleaning before their stay, for stays since 15.10.2026
// (docs/property-cases.md §5, docs/rollout/property-cases-1128.md, step «связка»).
//
// A review's booking is cut once it is settled, and its PMS id with it; our key of it is an HMAC whose
// secret stays in the functions. So the reviews are read again from the PMS (GET only) and matched to
// our rows by what both hold: listing, channel, overall and aspect scores, and the months of sending,
// arrival and departure. Only a match that is one-to-one both ways is linked; the rest are counted.
// Texts, names and the PMS's answers are never printed nor kept: `derive` writes ids, numbers and days
// to a file outside the repository, which is deleted after the run.
//
//   1. node scripts/hostaway-get.mjs "reviews?type=guest-to-host&submittedAtStart=2026-10-15&sortBy=submittedAt&sortOrder=asc&limit=500&offset=0" \
//        | node docs/one-off-writes/review-cleaning-links-backfill.mjs derive <out>/reviews.ndjson
//      (next pages: offset 500, … with a pause of 2.5 s, until a page holds fewer than 500)
//   2. the candidates: docs/rollout/property_cases_link_candidates.sql (one SELECT) → <out>/candidates.json
//   3. node docs/one-off-writes/review-cleaning-links-backfill.mjs sql <out>/reviews.ndjson <out>/candidates.json <out>/links.sql
//   4. run <out>/links.sql (one SELECT: links made, by kind, and their linked_at — write it down) —
//      locally psql; in the cloud only on the owner's word
//   5. delete <out>
// Rollback: docs/one-off-writes/review-cleaning-links-backfill-rollback.sql with that linked_at.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';

const CHANNEL = { 2018: 'airbnb', 2005: 'booking', 2002: 'vrbo', 2000: 'direct' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function month(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}/.test(value) ? value.slice(0, 7) : null;
}

function ratingsKey(ratings) {
  return JSON.stringify(
    Object.entries(ratings ?? {})
      .filter(([, score]) => typeof score === 'number')
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

function keyOf(row) {
  return [row.listing, row.channel, row.rating, ratingsKey(row.ratings), row.submitted, row.arrival, row.departure].join('|');
}

async function derive(out) {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  const items = Array.isArray(payload?.result) ? payload.result : [];
  let kept = 0;
  for (const item of items) {
    if (item.status !== 'published' || item.type !== 'guest-to-host' || !Number.isInteger(item.reservationId)) {
      continue;
    }
    const ratings = {};
    for (const entry of Array.isArray(item.reviewCategory) ? item.reviewCategory : []) {
      if (entry && typeof entry.category === 'string' && typeof entry.rating === 'number') {
        ratings[entry.category] = entry.rating;
      }
    }
    const row = {
      listing: String(item.listingMapId),
      channel: CHANNEL[item.channelId] ?? 'other',
      rating: typeof item.rating === 'number' ? item.rating : null,
      ratings,
      submitted: month(item.submittedAt),
      arrival: month(item.arrivalDate),
      departure: month(item.departureDate),
      reservation: item.reservationId,
    };
    appendFileSync(out, `${JSON.stringify(row)}\n`);
    kept += 1;
  }
  process.stdout.write(`page ${items.length} kept ${kept}\n`);
}

function sql(reviewsFile, candidatesFile, out) {
  const reviews = readFileSync(reviewsFile, 'utf8').trim().split('\n').filter(Boolean).map((line) => JSON.parse(line));
  const raw = JSON.parse(readFileSync(candidatesFile, 'utf8'));
  const candidates = (Array.isArray(raw) ? raw[0]?.rows ?? raw[0]?.candidates ?? raw : raw.rows) ?? [];
  const byKey = new Map();
  for (const review of reviews) {
    const key = keyOf(review);
    byKey.set(key, [...(byKey.get(key) ?? []), review]);
  }
  const ours = new Map();
  for (const signal of candidates) {
    const row = {
      id: signal.id,
      listing: String(signal.listing),
      channel: signal.channel,
      rating: signal.rating === null ? null : Number(signal.rating),
      ratings: Object.fromEntries(Object.entries(signal.ratings ?? {}).map(([k, v]) => [k, Number(v)])),
      submitted: month(signal.submitted),
      arrival: month(signal.arrival),
      departure: month(signal.departure),
    };
    const key = keyOf(row);
    ours.set(key, [...(ours.get(key) ?? []), row]);
  }
  const pairs = [];
  let ambiguous = 0;
  let unmatched = 0;
  for (const [key, signals] of ours) {
    const found = byKey.get(key) ?? [];
    if (found.length === 1 && signals.length === 1) {
      if (UUID.test(signals[0].id) && Number.isInteger(found[0].reservation)) {
        pairs.push(`('${signals[0].id}'::uuid, ${found[0].reservation}::bigint)`);
      }
    } else if (found.length === 0) {
      unmatched += signals.length;
    } else {
      ambiguous += signals.length;
    }
  }
  const body = pairs.length === 0
    ? `select jsonb_build_object('linked', 0) as result;\n`
    : `-- One-off: links reviews to the cleaning before their stay (stays since 15.10.2026). One SELECT.
-- linked_at of every link it makes is now() of this statement: the rollback deletes by it.
select coalesce(jsonb_object_agg(coalesce(x.kind, 'no_booking'), x.n), '{}'::jsonb)
       || jsonb_build_object('linked_at', now()) as result
from (select public.link_review_cleaning(v.id, v.reservation)::text as kind, count(*) as n
      from (values
${pairs.join(',\n')}
      ) v(id, reservation)
      group by 1) x;
`;
  writeFileSync(out, body);
  process.stdout.write(`reviews ${reviews.length} candidates ${candidates.length} pairs ${pairs.length} ambiguous ${ambiguous} unmatched ${unmatched}\n`);
}

const [mode, ...args] = process.argv.slice(2);
if (mode === 'derive') {
  await derive(args[0]);
} else if (mode === 'sql') {
  sql(args[0], args[1], args[2]);
} else {
  process.stderr.write('usage: derive <out.ndjson> | sql <reviews.ndjson> <candidates.json> <out.sql>\n');
  process.exit(1);
}
