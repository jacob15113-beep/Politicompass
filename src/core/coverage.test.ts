import { describe, expect, it } from 'vitest';
import { knownShare, needsDeepDive, thinCandidates, websiteGaps } from './coverage';
import { validateElection } from './validate';
import type { Election, Race } from './types';

const pos = (stance: 1 | null) => ({ stance, summary: 'x', sources: [{ url: 'https://example.com', title: 't', accessed: '2026-11-28' }] });

const race: Race = {
  id: 'r',
  office: 'o',
  kind: 'candidate',
  description: '',
  candidates: [
    { id: 'full', name: 'Full' },
    { id: 'thin', name: 'Thin' },
  ],
  statements: ['a', 'b', 'c'].map((id) => ({
    id,
    topic: 't',
    text: id,
    positions: { full: pos(1), thin: pos(id === 'a' ? 1 : null) },
  })),
};

const election: Election = { id: 'e', name: 'e', state: 'KY', date: '2026-11-03', type: 'general', status: 'reviewed', races: [race] };

describe('deep dive rule', () => {
  it('flags candidates known on fewer than half the statements', () => {
    expect(knownShare(race, 'thin')).toBeCloseTo(1 / 3);
    expect(needsDeepDive(race, 'thin')).toBe(true);
    expect(needsDeepDive(race, 'full')).toBe(false);
    expect(thinCandidates(election)).toEqual([
      { raceId: 'r', candidateId: 'thin', name: 'Thin', known: 1, total: 3, deepDiveDone: false },
    ]);
  });

  it('blocks review until a deep dive is recorded', () => {
    expect(validateElection(election).some((p) => p.includes('deepDive'))).toBe(true);
    const withDive: Election = {
      ...election,
      races: [{ ...race, candidates: [race.candidates[0], { ...race.candidates[1], deepDive: { date: '2026-11-28', summary: 's', checked: ['site'] } }] }],
    };
    expect(validateElection(withDive).filter((p) => p.includes('deepDive'))).toEqual([]);
  });
});

describe('campaign website rule', () => {
  it('lists contested candidates with no website check', () => {
    expect(websiteGaps(election).map((g) => g.candidateId)).toEqual(['full', 'thin']);
  });

  it('accepts a website or a dated no-website record', () => {
    const checked: Election = {
      ...election,
      races: [{ ...race, candidates: [{ ...race.candidates[0], website: 'https://example.com' }, { ...race.candidates[1], noWebsiteFound: '2026-11-29' }] }],
    };
    expect(websiteGaps(checked)).toEqual([]);
    expect(validateElection(checked).some((p) => p.includes('campaign website'))).toBe(false);
  });

  it('blocks review until websites are checked', () => {
    expect(validateElection(election).some((p) => p.includes('campaign website'))).toBe(true);
  });
});
