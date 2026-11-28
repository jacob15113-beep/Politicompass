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

/** Fewer compared statements than this and the match is flagged as unreliable. */
export const MIN_COMPARED = 2;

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
  /** True when too few statements could be compared to trust the score. */
  lowCoverage: boolean;
  comparisons: StatementComparison[];
}

export interface RaceResult {
  raceId: string;
  /** Sorted best match first; unscored candidates last. */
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
    lowCoverage: compared < Math.min(MIN_COMPARED, answered),
    comparisons,
  };
}

export function matchRace(race: Race, answers: Answers): RaceResult {
  const matches = race.candidates.map((c) => matchCandidate(race, c.id, answers));
  matches.sort((a, b) => {
    if (a.score === null && b.score === null) return 0;
    if (a.score === null) return 1;
    if (b.score === null) return -1;
    return b.score - a.score || b.compared - a.compared;
  });
  return { raceId: race.id, matches };
}

/** Races a voter sees, given their party in a closed primary. */
export function racesForVoter(election: Election, party?: string): Race[] {
  return election.races.filter((r) => !r.party || r.party === party);
}
