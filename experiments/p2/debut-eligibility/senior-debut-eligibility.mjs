// P2C3 experimental real-player admission gate. No changes to existing saves.
// Only admission with affirmative competitive senior club evidence is allowed.
// No player age, valuation, rating, squad registration or missing stat is proof.
export const VERSION = 'senior-debut-v1';
export function eligibleRealPlayer(key, registry) {
  if (typeof key !== 'string' || !key.includes(':') || registry?.version !== VERSION) return false;
  const i = key.indexOf(':');
  const club = key.slice(0, i), player = key.slice(i+1);
  return Object.hasOwn(registry.admittedByClub ?? {}, club) &&
    Array.isArray(registry.admittedByClub[club]) &&
    registry.admittedByClub[club].includes(player);
}
export function filterRealOpeningRows(rows, registry) {
  return rows.filter(row => eligibleRealPlayer(row.key, registry));
}
export function buildRegistry(candidate, audit, reviewed) {
  const keys = new Set(candidate.rows.map(r => r.key));
  if (keys.size !== candidate.rows.length || audit.meta.asOf !== candidate.meta.cutoff ||
      audit.meta.sourceRows !== keys.size) throw Error('Candidate/evidence mismatch');
  const excluded = new Set((candidate.meta.excludedOpeningPlayers ?? []).map(x => x.key));
  if ([...excluded].some(k => keys.has(k))) throw Error('Previously excluded key in opening source');
  const seen = new Set();
  const admitted = new Set();
  for (const x of audit.confirmed) {
    if (!keys.has(x.key) || seen.has(x.key) || !x.date || x.date > audit.meta.asOf) throw Error('Invalid positive record: '+x.key);
    seen.add(x.key); admitted.add(x.key);
  }
  const pending = new Map();
  for (const x of audit.pending) {
    if (!keys.has(x.key) || seen.has(x.key)) throw Error('Invalid pending record: '+x.key);
    seen.add(x.key); pending.set(x.key, x);
  }
  if (seen.size !== keys.size) throw Error('Audit does not cover every candidate row');
  for (const x of reviewed) {
    if (!pending.has(x.key) || admitted.has(x.key) || x.status !== 'verified-debut' ||
        !x.source?.startsWith('https://') || !x.evidence || !x.verifiedAsOf ||
        x.verifiedAsOf > audit.meta.asOf) throw Error('Invalid supplemental proof: '+x.key);
    admitted.add(x.key); pending.delete(x.key);
  }
  const admittedByClub = Object.create(null);
  for (const k of [...admitted].sort()) {
    const i = k.indexOf(':');
    (admittedByClub[k.slice(0,i)] ??= []).push(k.slice(i+1));
  }
  return { version: VERSION, asOf: audit.meta.asOf, sourceRows: keys.size,
    evidenceSHA256: audit.meta.sourceSHA256, admittedCount: admitted.size,
    pendingCount: pending.size, priorExcludedCount: excluded.size,
    admittedByClub, pendingKeys: [...pending.keys()].sort(),
    previouslyExcludedKeys: [...excluded].sort(), productionReady: false };
}
