# Politicompass

Voter guide app: researched candidate positions → agree/disagree quiz → matches. Kentucky pilot.

- Run `npm test` and `npm run build` before committing.
- Keep `src/core/` free of React/DOM code; it will be shared with a native app later.
- Election data must follow `docs/RESEARCH.md`. Never invent or infer a candidate position: unknown is `"stance": null`.
  Real-candidate data starts as `"status": "draft"` and only a person flips it to `"reviewed"`.
- Neutrality matters more than features: no party-based defaults, no loaded wording, show sources.
- Fictional test data uses `"status": "sample"` and made-up parties ("Party A"/"Party B").
