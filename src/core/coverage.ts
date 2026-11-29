import type { Election, Race } from './types';

/** Share of a race's statements where the candidate's stance is known (0–1). */
export function knownShare(race: Race, candidateId: string): number {
  if (race.statements.length === 0) return 1;
  const known = race.statements.filter((s) => s.positions[candidateId]?.stance != null).length;
  return known / race.statements.length;
}

/** Candidates with known stances on fewer than half the statements need a deep dive. */
export const DEEP_DIVE_THRESHOLD = 0.5;

export function needsDeepDive(race: Race, candidateId: string): boolean {
  return race.kind !== 'judicial' && knownShare(race, candidateId) < DEEP_DIVE_THRESHOLD;
}

export interface ThinCandidate {
  raceId: string;
  candidateId: string;
  name: string;
  known: number;
  total: number;
  deepDiveDone: boolean;
}

/** Every candidate in an election that falls under the deep-dive threshold. */
export function thinCandidates(election: Election): ThinCandidate[] {
  return election.races.flatMap((race) =>
    race.candidates
      .filter((c) => needsDeepDive(race, c.id))
      .map((c) => ({
        raceId: race.id,
        candidateId: c.id,
        name: c.name,
        known: Math.round(knownShare(race, c.id) * race.statements.length),
        total: race.statements.length,
        deepDiveDone: Boolean(c.deepDive),
      })),
  );
}

/** Contested candidate races, where every candidate's campaign website must be checked. */
export function needsWebsiteCheck(race: Race): boolean {
  return race.kind === 'candidate' && race.candidates.length > (race.voteFor ?? 1);
}

export interface WebsiteGap {
  raceId: string;
  candidateId: string;
  name: string;
}

/** Candidates in contested races with no campaign website and no record of searching for one. */
export function websiteGaps(election: Election): WebsiteGap[] {
  return election.races.filter(needsWebsiteCheck).flatMap((race) =>
    race.candidates
      .filter((c) => !c.website && !c.noWebsiteFound)
      .map((c) => ({ raceId: race.id, candidateId: c.id, name: c.name })),
  );
}
