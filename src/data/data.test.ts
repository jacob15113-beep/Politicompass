import { describe, expect, it } from 'vitest';
import { allElections } from './index';
import { validateElection } from '../core/validate';

describe('election data files', () => {
  it('has at least one election', () => {
    expect(allElections.length).toBeGreaterThan(0);
  });

  it.each(allElections.map((e) => [e.id, e] as const))('%s is valid', (_id, election) => {
    expect(validateElection(election)).toEqual([]);
  });
});
