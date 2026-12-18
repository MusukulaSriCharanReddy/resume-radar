# Contributing to Resume Radar

First off, thank you! Resume Radar is built by and for students and early-career folks, and every contribution helps someone land an interview. The whole project is Python, so if you have written a Python script for a class, you can contribute. Whether this is your first pull request ever or your hundredth, you are welcome here.

## Ways to help

| You have… | Try this |
| --- | --- |
| 10 minutes | Add a missing skill or alias to [`resume_radar/engine/skills.py`](resume_radar/engine/skills.py) |
| 30 minutes | Add a weak phrase, action verb or buzzword to [`resume_radar/engine/lexicon.py`](resume_radar/engine/lexicon.py) |
| 30 minutes | Refresh a statistic or add a cited source in [`resume_radar/data/outlook.py`](resume_radar/data/outlook.py) (see [docs/SOURCES.md](docs/SOURCES.md)) |
| An afternoon | Pick a [`good first issue`](https://github.com/MusukulaSriCharanReddy/resume-radar/labels/good%20first%20issue) |
| A weekend | Improve the scoring, add a new check, or build a UI feature from the roadmap in the README |

You can also help by reporting a score that feels wrong (with redacted text), improving the docs, or sharing the tool with friends.

## Getting set up

You need [Python](https://www.python.org/downloads/) 3.10 or newer and Git.

```bash
git clone https://github.com/<your-username>/resume-radar.git
cd resume-radar
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
streamlit run streamlit_app.py     # open http://localhost:8501
```

Useful commands:

| Command | What it does |
| --- | --- |
| `streamlit run streamlit_app.py` | Start the web app. It reloads when you save a file |
| `pytest` | Run all the tests |
| `pytest tests/test_engine.py -k skills` | Run only the tests whose names match "skills" |
| `ruff check .` | Find common mistakes |
| `ruff format .` | Format the code the way the project does |
| `python -m resume_radar examples/resume.txt examples/job-frontend-intern.txt` | Score from the terminal |

## Project layout

```
resume_radar/
  engine/          Pure Python scoring engine. No network, no AI. Start here.
    skills.py      Skills dictionary (name, category, aliases)
    lexicon.py     Action verbs, weak openers, buzzwords, section headings
    analyze.py     Parsing, matching, scoring and suggestions
    reality.py     Reality check: field outlook and future skills
    text.py        Text helpers (normalising, term matching, stemming)
    models.py      Dataclasses for the results
  data/            Cited outlook data and sample inputs
  web/             HTML, SVG and CSS pieces for the app
  files.py         PDF / DOCX reading
  report.py        Markdown report export
  ai_coach.py      Opt-in AI coach
  cli.py           Command-line entry point
streamlit_app.py   The web app layout
tests/             pytest tests
```

## Making a change

1. **Open or claim an issue** for anything bigger than a small fix, so we can agree on the approach before you spend time on it. Comment "I'd like to work on this" and a maintainer will assign it to you.
2. **Fork** the repo and create a branch: `git checkout -b feat/short-description`.
3. **Make your change.** Keep pull requests small and focused on one thing.
4. **Add tests** for any engine change in `tests/`. If you fix a mismatch, add a test that would have caught it.
5. **Run the checks:** `ruff check . && ruff format --check . && pytest`.
6. **Open a pull request** and fill in the template. Screenshots are great for UI changes.

### Adding a skill

Open [`resume_radar/engine/skills.py`](resume_radar/engine/skills.py) and add an entry in the right category:

```python
(Skill("Svelte", "frontend", ["sveltekit", "svelte.js"]),)
```

- The first value is the name users see. Use the spelling most job posts use.
- The list holds aliases: other ways people write it. They are matched as whole words, ignoring case.
- If the name is also a normal English word (like "Go", "Swift" or "Excel"), add `case_sensitive=True`.
- Avoid aliases that are common words. `"rest"` would match "the rest of the team".

Then add a quick test in `tests/test_engine.py`, for example:

```python
def test_finds_sveltekit():
    assert "Svelte" in skill_names("Experience with SvelteKit")
```

### Changing the scoring

Scoring weights live near the end of [`analyze.py`](resume_radar/engine/analyze.py). If you change them, explain why in your pull request, update `test_sample_scores_stay_stable`, and update the "How the score works" table in the README. Scores should stay explainable: every point should map to something a student can fix.

### Changing the app

The page layout is in [`streamlit_app.py`](streamlit_app.py). Custom pieces like the score ring, radar chart and fix cards are in [`resume_radar/web/components.py`](resume_radar/web/components.py), and the look is in [`style.css`](resume_radar/web/style.css). Escape any text that comes from a user with `esc()` before you put it into HTML.

## Style

- Python 3.10+, with type hints on public functions.
- Keep the engine pure: no network, no file access, no randomness. Same input, same output.
- Prefer clear names and small functions over clever code. Comments explain *why*.
- `ruff format` decides the formatting, so you never have to argue about it.
- UI: keep it readable on a phone, and respect `prefers-reduced-motion` for animations.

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

Every number or claim about the job market must come from a source in [`resume_radar/data/outlook.py`](resume_radar/data/outlook.py). No made-up or uncited statistics, in the app or in the AI coach's instructions. See [docs/SOURCES.md](docs/SOURCES.md).

## Code of conduct

By taking part you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md). Be kind, assume good intent, and help newcomers.

## Questions?

Open a [discussion](https://github.com/MusukulaSriCharanReddy/resume-radar/discussions) or comment on an issue. No question is too small.
