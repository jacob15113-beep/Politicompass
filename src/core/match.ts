import type { Confidence, Election, Race, Stance } from './types';

/** How much a voter cares about a statement. */
export type Importance = 1 | 2 | 3;

export const IMPORTANCE_LABELS: Record<Importance, string> = {
  1: 'A little',
  2: 'Somewhat',
  3: 'A lot',
};

export interface Answer {
  stance: Stance;
  importance: Importance;
}

/** Voter answers keyed by statement id. A missing key means skipped. */
export type Answers = Record<string, Answer>;

/** Less-certain research counts for less in the score. */
export const CONFIDENCE_WEIGHT: Record<Confidence, number> = {
  high: 1,
  medium: 0.75,
  low: 0.5,
};


export interface StatementComparison {
  statementId: string;
  voter: Stance;
  candidate: Stance | null;
  /** 0 to 1, or null when the candidate's position is unknown. */
  agreement: number | null;
}

export interface CandidateMatch {
  candidateId: string;
  /** 0 to 100, or null when nothing could be compared. */
  score: number | null;
  /** Number of answered statements where the candidate's stance is known. */
  compared: number;
  /** Number of statements the voter answered in this race. */
  answered: number;
  /**
   * True when the candidate's stance is known on fewer than half of the
   * questions the voter answered. These candidates aren't ranked.
   */
  lowCoverage: boolean;
  comparisons: StatementComparison[];
}

export interface RaceResult {
  raceId: string;
  /**
   * Ranked candidates (enough information) best first, then candidates with
   * limited information, then candidates with no comparable positions.
   */
  matches: CandidateMatch[];
}

/** 1 when identical, 0 when at opposite ends of the scale. */
export function agreement(a: Stance, b: Stance): number {
  return 1 - Math.abs(a - b) / 4;
}

export function matchCandidate(race: Race, candidateId: string, answers: Answers): CandidateMatch {
  let weighted = 0;
  let totalWeight = 0;
  let compared = 0;
  let answered = 0;
  const comparisons: StatementComparison[] = [];

  for (const statement of race.statements) {
    const answer = answers[statement.id];
    if (!answer) continue;
    answered++;
    const position = statement.positions[candidateId];
    const stance = position?.stance ?? null;
    if (stance === null) {
      comparisons.push({ statementId: statement.id, voter: answer.stance, candidate: null, agreement: null });
      continue;
    }
    const agree = agreement(answer.stance, stance);
    const weight = answer.importance * CONFIDENCE_WEIGHT[position.confidence ?? 'medium'];
    weighted += agree * weight;
    totalWeight += weight;
    compared++;
    comparisons.push({ statementId: statement.id, voter: answer.stance, candidate: stance, agreement: agree });
  }

  return {
    candidateId,
    score: totalWeight > 0 ? Math.round((weighted / totalWeight) * 100) : null,
    compared,
    answered,
    lowCoverage: answered > 0 && compared * 2 < answered,
    comparisons,
  };
}

/** 0 = ranked, 1 = limited information, 2 = nothing comparable. */
function tier(m: CandidateMatch): number {
  if (m.score === null) return 2;
  return m.lowCoverage ? 1 : 0;
}

/** True when the candidate has enough known positions to be ranked. */
export function isRanked(m: CandidateMatch): boolean {
  return tier(m) === 0;
}

export function matchRace(race: Race, answers: Answers): RaceResult {
  const matches = race.candidates.map((c) => matchCandidate(race, c.id, answers));
  matches.sort((a, b) => tier(a) - tier(b) || (b.score ?? 0) - (a.score ?? 0) || b.compared - a.compared);
  return { raceId: race.id, matches };
}

/** A voter's district picks, keyed by area type. Missing = not sure (show all). */
export type AreaPicks = Record<string, string>;

/** Area types in an election and the district names for each, in ballot order. */
export function areaOptions(election: Election): { type: string; names: string[] }[] {
  const byType = new Map<string, string[]>();
  for (const r of election.races) {
    if (!r.area) continue;
    const names = byType.get(r.area.type) ?? [];
    if (!names.includes(r.area.name)) names.push(r.area.name);
    byType.set(r.area.type, names);
  }
  return [...byType].map(([type, names]) => ({ type, names }));
}

/**
 * Races a voter sees, given their party in a closed primary and their districts.
 * When a district type isn't picked, every race of that type is shown.
 */
export function racesForVoter(election: Election, party?: string, areas: AreaPicks = {}): Race[] {
  return election.races.filter((r) => {
    if (r.party && r.party !== party) return false;
    if (r.area && areas[r.area.type] !== undefined && areas[r.area.type] !== r.area.name) return false;
    return true;
  });
}
