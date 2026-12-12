import { describe, expect, it } from 'vitest';
import { agreement, areaOptions, isRanked, matchCandidate, matchRace, racesForVoter, type Answers } from './match';
import type { Election, Race } from './types';

const race: Race = {
  id: 'r',
  office: 'Test office',
  kind: 'candidate',
  description: '',
  candidates: [
    { id: 'a', name: 'A' },
    { id: 'b', name: 'B' },
    { id: 'c', name: 'C' },
  ],
  statements: [
    {
      id: 's1',
      topic: 't',
      text: 'one',
      positions: {
        a: { stance: 2, confidence: 'high', summary: 'x', sources: [] },
        b: { stance: -2, confidence: 'high', summary: 'x', sources: [] },
        c: { stance: null, summary: 'unknown', sources: [] },
      },
    },
    {
      id: 's2',
      topic: 't',
      text: 'two',
      positions: {
        a: { stance: 1, confidence: 'high', summary: 'x', sources: [] },
        b: { stance: 1, confidence: 'low', summary: 'x', sources: [] },
        c: { stance: null, summary: 'unknown', sources: [] },
      },
    },
  ],
};

describe('agreement', () => {
  it('is 1 for identical stances and 0 for opposite ends', () => {
    expect(agreement(2, 2)).toBe(1);
    expect(agreement(-2, 2)).toBe(0);
    expect(agreement(0, 1)).toBe(0.75);
  });
});

describe('matchCandidate', () => {
  const answers: Answers = { s1: { stance: 2, importance: 2 }, s2: { stance: 1, importance: 1 } };

  it('scores a perfect match as 100', () => {
    const m = matchCandidate(race, 'a', answers);
    expect(m.score).toBe(100);
    expect(m.compared).toBe(2);
    expect(m.lowCoverage).toBe(false);
  });

  it('weights by importance and confidence', () => {
    // s1: agreement 0, weight 2*1 = 2. s2: agreement 1, weight 1*0.5 = 0.5. → 0.5/2.5 = 20
    expect(matchCandidate(race, 'b', answers).score).toBe(20);
  });

  it('never guesses unknown positions', () => {
    const m = matchCandidate(race, 'c', answers);
    expect(m.score).toBeNull();
    expect(m.compared).toBe(0);
    expect(m.answered).toBe(2);
    expect(m.lowCoverage).toBe(true);
    expect(m.comparisons.every((c) => c.agreement === null)).toBe(true);
  });

  it('ignores skipped statements', () => {
    const m = matchCandidate(race, 'b', { s2: { stance: 1, importance: 3 } });
    expect(m.score).toBe(100);
    expect(m.answered).toBe(1);
    expect(m.lowCoverage).toBe(false);
  });
});

describe('limited information', () => {
  // d agrees perfectly but is known on only 1 of 3 answered statements.
  const thinRace: Race = {
    ...race,
    candidates: [...race.candidates, { id: 'd', name: 'D' }],
    statements: [
      ...race.statements.map((s) => ({ ...s, positions: { ...s.positions, d: { stance: null, summary: 'u', sources: [] } } })),
      {
        id: 's3',
        topic: 't',
        text: 'three',
        positions: {
          a: { stance: -2, confidence: 'high', summary: 'x', sources: [] },
          b: { stance: -2, confidence: 'high', summary: 'x', sources: [] },
          c: { stance: null, summary: 'u', sources: [] },
          d: { stance: 2, confidence: 'high', summary: 'x', sources: [] },
        },
      },
    ],
  };
  const answers: Answers = {
    s1: { stance: 2, importance: 2 },
    s2: { stance: 1, importance: 2 },
    s3: { stance: 2, importance: 2 },
  };

  it('flags candidates known on fewer than half the answered questions', () => {
    const d = matchCandidate(thinRace, 'd', answers);
    expect(d.score).toBe(100);
    expect(d.lowCoverage).toBe(true);
    expect(isRanked(d)).toBe(false);
  });

  it('ranks well-covered candidates above a limited-information candidate with a higher score', () => {
    const order = matchRace(thinRace, answers).matches.map((m) => m.candidateId);
    expect(order).toEqual(['a', 'b', 'd', 'c']);
  });
});

describe('matchRace', () => {
  it('sorts best match first and unscored candidates last', () => {
    const result = matchRace(race, { s1: { stance: -2, importance: 3 } });
    expect(result.matches.map((m) => m.candidateId)).toEqual(['b', 'a', 'c']);
  });
});

describe('racesForVoter with districts', () => {
  const election: Election = {
    id: 'g',
    name: 'g',
    state: 'KY',
    date: '2026-11-03',
    type: 'general',
    status: 'sample',
    races: [
      { ...race, id: 'county' },
      { ...race, id: 'hd25', area: { type: 'State House district', name: 'District 25' } },
      { ...race, id: 'hd26', area: { type: 'State House district', name: 'District 26' } },
    ],
  };

  it('lists district options', () => {
    expect(areaOptions(election)).toEqual([{ type: 'State House district', names: ['District 25', 'District 26'] }]);
  });

  it("shows only the voter's district, or all when not sure", () => {
    expect(racesForVoter(election, undefined, { 'State House district': 'District 26' }).map((r) => r.id)).toEqual(['county', 'hd26']);
    expect(racesForVoter(election).map((r) => r.id)).toEqual(['county', 'hd25', 'hd26']);
  });
});

describe('racesForVoter', () => {
  const election: Election = {
    id: 'e',
    name: 'e',
    state: 'KY',
    date: '2027-05-18',
    type: 'primary',
    status: 'sample',
    parties: ['P', 'Q'],
    races: [
      { ...race, id: 'p-race', party: 'P' },
      { ...race, id: 'q-race', party: 'Q' },
      { ...race, id: 'open-race' },
    ],
  };

  it("shows only the voter's party races plus nonpartisan races", () => {
    expect(racesForVoter(election, 'P').map((r) => r.id)).toEqual(['p-race', 'open-race']);
  });
});
