# Contributing to Resume Radar

First off, thank you! Resume Radar is built by and for students and early-career folks, and every contribution helps someone land an interview. Whether this is your first pull request ever or your hundredth, you are welcome here.

## Ways to help

| You have… | Try this |
| --- | --- |
| 10 minutes | Add a missing skill or alias to [`src/engine/skills.ts`](src/engine/skills.ts) |
| 30 minutes | Add a weak phrase, action verb or buzzword to [`src/engine/lexicon.ts`](src/engine/lexicon.ts) |
| 30 minutes | Refresh a statistic or add a cited source in [`src/data/outlook.ts`](src/data/outlook.ts) (see [docs/SOURCES.md](docs/SOURCES.md)) |
| An afternoon | Pick a [`good first issue`](https://github.com/MusukulaSriCharanReddy/resume-radar/labels/good%20first%20issue) |
| A weekend | Improve the scoring, add a new check, or build a UI feature from the roadmap in the README |

You can also help by reporting a score that feels wrong (with redacted text), improving the docs, or sharing the tool with friends.

## Getting set up

You need [Node.js](https://nodejs.org) 22.18 or newer.

```bash
git clone https://github.com/<your-username>/resume-radar.git
cd resume-radar
npm install
npm run dev        # open http://localhost:5173
```

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app with hot reload |
| `npm test` | Run the engine tests once (`npm run test:watch` to keep watching) |
| `npm run typecheck` | Check types |
| `npm run build` | Production build into `dist/` |
| `npm run cli -- examples/resume.txt examples/job-frontend-intern.txt` | Score from the terminal |

## Project layout

```
src/
  engine/        Pure TypeScript scoring engine. No DOM, no network. Start here.
    skills.ts    Skills dictionary (name, category, aliases)
    lexicon.ts   Action verbs, weak openers, buzzwords, section headings
    analyze.ts   Parsing, matching, scoring and suggestions
    text.ts      Text helpers (normalising, term matching, stemming)
  components/    Reusable UI pieces (nav, shader, cursor, charts…)
  sections/      Page sections: analyzer form and results
  data/          Sample jobs, sample resume, page copy
  lib/           File reading (PDF / DOCX) and report export
tests/           Vitest tests for the engine
cli/             Command-line entry point
```

## Making a change

1. **Open or claim an issue** for anything bigger than a small fix, so we can agree on the approach before you spend time on it. Comment "I'd like to work on this" and a maintainer will assign it to you.
2. **Fork** the repo and create a branch: `git checkout -b feat/short-description`.
3. **Make your change.** Keep pull requests small and focused on one thing.
4. **Add tests** for any engine change in `tests/engine.test.ts`. If you fix a mismatch, add a test that would have caught it.
5. **Run the checks:** `npm run typecheck && npm test && npm run build`.
6. **Open a pull request** and fill in the template. Screenshots are great for UI changes.

### Adding a skill

Open [`src/engine/skills.ts`](src/engine/skills.ts) and add an entry in the right category:

```ts
{ name: 'Svelte', category: 'frontend', aliases: ['sveltekit', 'svelte.js'] },
```

- `name` is what users see. Use the spelling most job posts use.
- `aliases` are other ways people write it. They are matched case-insensitively as whole words.
- If the name is also a normal English word (like "Go", "Swift" or "Excel"), set `caseSensitive: true`.
- Avoid aliases that are common words. `"rest"` would match "the rest of the team".

Then add a quick test, for example:

```ts
expect(extractSkills('Experience with SvelteKit').map((s) => s.name)).toContain('Svelte');
```

### Changing the scoring

Scoring weights live at the bottom of [`analyze.ts`](src/engine/analyze.ts). If you change them, explain why in your pull request and update the "How the score works" table in the README. Scores should stay explainable: every point should map to something a student can fix.

## Style

- TypeScript everywhere, strict mode.
- Keep the engine pure: no DOM, no `fetch`, no randomness. It must run in the browser, in Node and in tests.
- Prefer clear names and small functions over clever code. Comments explain *why*.
- Formatting follows `.editorconfig` and `.prettierrc` (single quotes, trailing commas).
- UI: respect `prefers-reduced-motion`, keep things keyboard accessible, and check mobile widths.

## Commit messages

Short and in the present tense. Prefixes help but are not required:

```
feat: detect certifications section
fix: stop matching "Go" in "go above and beyond"
docs: explain keyword scoring
```

## Privacy rule

Resume Radar must never send resume or job text anywhere without the user's clear opt-in. Pull requests that add analytics, tracking or network calls with user data will not be merged. Optional features that call an external service, like the AI coach, must be off by default, explained in the UI, and use the user's own key.

## Data rule

Every number or claim about the job market must come from a source in [`src/data/outlook.ts`](src/data/outlook.ts). No made-up or uncited statistics, in the app or in the AI coach's instructions. See [docs/SOURCES.md](docs/SOURCES.md).

## Code of conduct

By taking part you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md). Be kind, assume good intent, and help newcomers.

## Questions?

Open a [discussion](https://github.com/MusukulaSriCharanReddy/resume-radar/discussions) or comment on an issue. No question is too small.
