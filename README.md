# Politicompass

Most voters know who they want for president and guess on everything else. Politicompass researches every race on
your ballot and turns the candidates' positions into a short agree/disagree questionnaire. You answer the questions and
see who matches your views, with sources, plus a printable cheat sheet to bring to the polls.

**Pilot:** Kentucky, starting with the May 2027 primary and the November 2027 statewide general election.

## How it works

- Candidate research is done ahead of time and stored as reviewed JSON files in `src/data/elections/`
  (see [docs/RESEARCH.md](docs/RESEARCH.md)).
- The app is a static site: the quiz and matching run entirely in the browser. Answers never leave the device.
- Matching: for each candidate, agreement on each answered question (1 = same answer, 0 = opposite ends of the scale),
  weighted by how much the question matters to you and how confident the research is. Unknown positions are skipped,
  never guessed, and results show how many questions each score is based on.

## Development

```sh
npm install
npm run dev      # local dev server
npm test         # matching logic + data validation
npm run build    # production build into dist/
npm run report   # research gaps: candidates needing a deep dive, validation problems
```

Draft elections are hidden in the app. Add `?drafts` to the URL to preview them.

## Layout

- `src/core/` — data types, matching and data validation. Plain TypeScript with no UI code, so a future native app can
  reuse it.
- `src/data/elections/` — one JSON file per election. `status: "sample"` files are fictional test data.
- `src/ui/` — the React web app.
- `.github/workflows/deploy.yml` — tests, builds and deploys to GitHub Pages on push to `main`.
