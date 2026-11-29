import { needsDeepDive, needsWebsiteCheck } from './coverage';
import { STANCES, type Election } from './types';

/**
 * Checks an election data file for mistakes that would mislead voters:
 * missing sources, positions for unknown candidates, duplicate ids, etc.
 * Returns a list of problems; an empty list means the file is valid.
 */
export function validateElection(e: Election): string[] {
  const problems: string[] = [];
  const where = (...parts: string[]) => [e.id, ...parts].join(' › ');

  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date)) problems.push(where('date is not YYYY-MM-DD'));
  if (e.type === 'primary' && !e.parties?.length) problems.push(where('primary has no parties listed'));

  const raceIds = new Set<string>();
  for (const race of e.races) {
    for (const c of race.candidates) {
      if (c.website && !/^https?:\/\//.test(c.website)) problems.push(where(race.id, `bad website url for "${c.id}"`));
    }
    const r = (msg: string) => where(race.id, msg);
    if (raceIds.has(race.id)) problems.push(r('duplicate race id'));
    raceIds.add(race.id);
    if (race.party && !e.parties?.includes(race.party)) problems.push(r(`party "${race.party}" not in election parties`));
    if (race.candidates.length === 0) problems.push(r('no candidates'));
    if (race.area && (!race.area.type.trim() || !race.area.name.trim())) problems.push(r('area needs a type and name'));

    const candidateIds = new Set<string>();
    for (const c of race.candidates) {
      if (candidateIds.has(c.id)) problems.push(r(`duplicate candidate id "${c.id}"`));
      candidateIds.add(c.id);
    }

    // Campaign websites are the first research stop for every contested candidate.
    if (e.status === 'reviewed' && needsWebsiteCheck(race)) {
      for (const c of race.candidates) {
        if (!c.website && !c.noWebsiteFound) {
          problems.push(r(`"${c.id}" has no campaign website and no noWebsiteFound date`));
        }
      }
    }

    // Low-information candidates must get a recorded deep dive before review.
    if (e.status === 'reviewed') {
      for (const c of race.candidates) {
        if (needsDeepDive(race, c.id) && !c.deepDive) {
          problems.push(r(`"${c.id}" has known positions on fewer than half the statements and no deepDive record`));
        }
      }
    }

    if (race.kind === 'judicial' && race.statements.length > 0) {
      problems.push(r('judicial races should not have policy statements'));
    }

    const statementIds = new Set<string>();
    for (const s of race.statements) {
      const st = (msg: string) => where(race.id, s.id, msg);
      if (statementIds.has(s.id)) problems.push(st('duplicate statement id'));
      statementIds.add(s.id);
      for (const id of Object.keys(s.positions)) {
        if (!candidateIds.has(id)) problems.push(st(`position for unknown candidate "${id}"`));
      }
      for (const c of race.candidates) {
        const p = s.positions[c.id];
        if (!p) {
          problems.push(st(`missing position for "${c.id}" (use stance: null if unknown)`));
          continue;
        }
        if (p.stance !== null && !STANCES.includes(p.stance)) problems.push(st(`invalid stance for "${c.id}"`));
        if (p.stance !== null && p.sources.length === 0 && e.status !== 'sample') {
          problems.push(st(`known stance for "${c.id}" has no sources`));
        }
        if (!p.summary.trim()) problems.push(st(`empty summary for "${c.id}"`));
        for (const src of p.sources) {
          if (!/^https?:\/\//.test(src.url)) problems.push(st(`bad source url "${src.url}"`));
        }
      }
    }
  }
  return problems;
}
