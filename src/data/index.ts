import type { Election } from '../core/types';

// Every JSON file in ./elections is bundled automatically.
const files = import.meta.glob<{ default: Election }>('./elections/*.json', { eager: true });

/** All elections, soonest first. Drafts are left out of the app. */
export const elections: Election[] = Object.values(files)
  .map((m) => m.default)
  .filter((e) => e.status !== 'draft')
  .sort((a, b) => a.date.localeCompare(b.date));

export const allElections: Election[] = Object.values(files).map((m) => m.default);
