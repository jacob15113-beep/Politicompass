// Prints research gaps for every election data file:
// candidates who need a deep dive, and validation problems.
// Usage: npm run report
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { thinCandidates, websiteGaps } from '../src/core/coverage';
import { validateElection } from '../src/core/validate';
import type { Election } from '../src/core/types';

const dir = join(import.meta.dirname, '../src/data/elections');
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  const e = JSON.parse(readFileSync(join(dir, file), 'utf8')) as Election;
  console.log(`\n${e.name} [${e.status}]`);
  const thin = thinCandidates(e);
  if (thin.length === 0) console.log('  No candidates under the deep-dive threshold.');
  for (const t of thin) {
    const mark = t.deepDiveDone ? 'deep dive done' : 'NEEDS DEEP DIVE';
    console.log(`  ${t.raceId}: ${t.name} — ${t.known}/${t.total} positions known — ${mark}`);
  }
  const gaps = websiteGaps(e);
  if (gaps.length) console.log(`  Campaign website not yet checked (${gaps.length}):`);
  for (const g of gaps) console.log(`    ${g.raceId}: ${g.name}`);
  for (const p of validateElection(e)) console.log(`  ! ${p}`);
}
