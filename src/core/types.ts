// Data model for elections, races, candidates and their researched positions.
// Everything here is plain data so it can be shared with a future native app.

/** Five-point agreement scale: -2 strongly disagree … +2 strongly agree. */
export type Stance = -2 | -1 | 0 | 1 | 2;

export const STANCE_LABELS: Record<Stance, string> = {
  [-2]: 'Strongly disagree',
  [-1]: 'Disagree',
  [0]: 'Neutral',
  [1]: 'Agree',
  [2]: 'Strongly agree',
};

export const STANCES: Stance[] = [-2, -1, 0, 1, 2];

export type Confidence = 'high' | 'medium' | 'low';

export interface Source {
  url: string;
  title: string;
  /** ISO date the source was read, e.g. "2026-11-28". */
  accessed: string;
}

/** A candidate's researched position on one statement. */
export interface Position {
  /** null means the position is unknown. Never guess. */
  stance: Stance | null;
  /** One or two neutral sentences explaining the position, or why it is unknown. */
  summary: string;
  confidence?: Confidence;
  sources: Source[];
}

export interface Candidate {
  id: string;
  name: string;
  party?: string;
  incumbent?: boolean;
  /** Campaign website (not a government office page or aggregator). */
  website?: string;
  /**
   * ISO date a search found no campaign website. Every candidate in a
   * contested race needs either `website` or this before review.
   */
  noWebsiteFound?: string;
  bio?: string;
  /** Sources backing the bio and background details. */
  sources?: Source[];
  /**
   * Record of the extra research pass done when this candidate had known
   * positions on fewer than half of the race's statements.
   */
  deepDive?: DeepDive;
}

export interface DeepDive {
  /** ISO date the deep dive was done. */
  date: string;
  /** Neutral one-paragraph summary of what was found (or that little exists). */
  summary: string;
  /** Kinds of sources searched, e.g. "Campaign website", "Vote411 guide". */
  checked: string[];
}

/** An agree/disagree statement shown to the voter. */
export interface Statement {
  id: string;
  /** Short topic label, e.g. "Education". */
  topic: string;
  /** Neutral statement the voter rates, e.g. "The state should …". */
  text: string;
  /** Optional plain-language context shown under the statement. */
  context?: string;
  /** Keyed by candidate id. */
  positions: Record<string, Position>;
}

export type RaceKind =
  /** Normal race where candidates take policy positions. */
  | 'candidate'
  /** Judicial race: candidates usually can't state positions; show info only. */
  | 'judicial'
  /** Ballot measure: the "candidates" are the Yes and No options. */
  | 'measure';

export interface Race {
  id: string;
  office: string;
  kind: RaceKind;
  /** Plain-language description of what this office or measure does. */
  description: string;
  /** For closed primaries: only voters of this party see the race. */
  party?: string;
  /** How many candidates a voter may pick (default 1). */
  voteFor?: number;
  /**
   * Set when only voters in part of the election area see this race,
   * e.g. { type: "State House district", name: "District 25" }.
   */
  area?: RaceArea;
  candidates: Candidate[];
  statements: Statement[];
}

export interface RaceArea {
  /** Kind of district; races sharing a type are alternatives (a voter is in one). */
  type: string;
  name: string;
}

export type ElectionStatus =
  /** Fictional data used for development and demos. */
  | 'sample'
  /** Research in progress; not shown to users by default. */
  | 'draft'
  /** Research checked by a person. */
  | 'reviewed';

export interface Election {
  id: string;
  name: string;
  state: string;
  /** ISO date of election day. */
  date: string;
  type: 'primary' | 'general' | 'special';
  status: ElectionStatus;
  /** Parties with a closed primary ballot (primaries only). */
  parties?: string[];
  notes?: string;
  /** Shown on the district picker: how a voter can look up their districts. */
  areaHelp?: string;
  races: Race[];
}
