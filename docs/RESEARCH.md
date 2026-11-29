# Research guidelines

These rules apply to every election data file in `src/data/elections/`. The app is only as trustworthy as this data.

## Workflow

1. **List the ballot.** Get the official candidate list from the Kentucky State Board of Elections / Secretary of State
   after the filing deadline. For county races, use the county clerk's sample ballot.
2. **Create the file** as `src/data/elections/<id>.json` with `"status": "draft"`. Drafts are hidden from the app.
3. **Find every candidate's campaign website first.** Search for it as soon as the ballot is known and read its
   issues / platform page before anything else. Record it as `website`. If a careful search finds none, record
   the date as `noWebsiteFound` (a campaign Facebook page can stand in as a source, but not as `website`).
   The validator won't pass a `reviewed` file until every candidate in a contested race has one or the other.
4. **Research each candidate** (see sources below). Record every position with a source.
5. **Write statements** for each race (see rules below).
6. **Review.** A person checks every position against its source, then changes the status to `"reviewed"`.
7. Run `npm test` — the data validator must pass.

## Sources, roughly in order of preference

- The candidate's own words: **campaign website (always check first)**, voter guide questionnaires (Vote411 / League of Women Voters,
  local newspapers), debate and forum recordings, official social media.
- Voting record for current or former officeholders (Kentucky General Assembly records, OpenStates, Congress.gov).
- Reputable news coverage that quotes the candidate directly.
- Ballotpedia for background and the candidate list (not as the only source for a position).

Avoid: opponents' ads, partisan scorecards as the only source, anonymous claims, AI summaries without a primary source.

## Positions

- `stance` is where the candidate would answer the statement on the 5-point scale.
- **If you can't find it, use `"stance": null`** and say so in `summary`. Never infer a position from party.
- `confidence`: `high` = explicit statement or vote; `medium` = clear but indirect; `low` = vague or old.
- `summary`: one or two neutral sentences, no adjectives that praise or criticize.
- Every known stance needs at least one source with the date you read it.

## Deep dive for low-information candidates

If a candidate has a known stance on **fewer than half** of a race's statements, do a second, harder search before
review. Check, at minimum:

- Campaign website and campaign social media (Facebook is common for local races)
- Ballotpedia candidate survey, Vote411 / League of Women Voters guide
- Local newspaper questionnaires and coverage (for Hardin County: The News-Enterprise)
- Candidate forum and debate recordings or coverage; local radio/TV interviews
- Public meeting minutes or votes, if they have held any office (city council, school board, fiscal court)
- If still thin: contact the campaign with the race's statements as a questionnaire, and record the reply as a source

Record the result on the candidate as `deepDive` (`date`, a neutral `summary`, and the kinds of sources `checked`).
The app shows this note to voters, and the validator will not pass a `reviewed` file until every low-information
candidate has one. Run `npm run report` to list candidates that still need a deep dive.

## Statements

- 3–8 per race, only on issues where the candidates actually **differ** and that the office actually controls.
- Neutral, plain wording a voter can understand without background. One idea per statement.
- No loaded words ("job-killing", "common-sense", "extreme"), no candidate or party names.
- Mix directions: about half should be worded so that "agree" is the more conservative answer and half so it's the
  more progressive one, which keeps habitual "agree" clicking from skewing results.
- Add `context` when a voter needs a fact to answer (e.g. what the current law is).

## Special race types

- **Judicial** (`"kind": "judicial"`): Kentucky judicial candidates are limited in what they can promise. Use no
  statements; give background in each candidate's `bio` (experience, current role).
- **Ballot measures** (`"kind": "measure"`): candidates are `yes` and `no`; the `bio` explains in plain words what each
  vote does. Statements describe what the measure would change.
- **Uncontested races**: include them so the cheat sheet is complete, with no statements.
