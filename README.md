<div align="center">

# 📡 Resume Radar

**See your resume the way the job post does.**

Built for students and new grads. Paste a job description, drop in your resume, and get a match score, the skills you are missing,<br />a ranked list of fixes, and a **reality check** on the skills that will matter over the next few years, backed by cited research.<br />Free, open source, and written in **Python**, so any student can read it, run it and improve it.

[![CI](https://github.com/MusukulaSriCharanReddy/resume-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/MusukulaSriCharanReddy/resume-radar/actions/workflows/ci.yml)
[![Python 3.10+](https://img.shields.io/badge/python-3.10%2B-3776ab.svg?logo=python&logoColor=white)](https://www.python.org)
[![Streamlit](https://img.shields.io/badge/built%20with-Streamlit-ff4b4b.svg?logo=streamlit&logoColor=white)](https://streamlit.io)
[![License: MIT](https://img.shields.io/badge/license-MIT-d7ff3e.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-5ef0b1.svg)](CONTRIBUTING.md)
[![Good first issues](https://img.shields.io/github/issues/MusukulaSriCharanReddy/resume-radar/good%20first%20issue?color=ffb547&label=good%20first%20issues)](https://github.com/MusukulaSriCharanReddy/resume-radar/labels/good%20first%20issue)

[**Try it live →**](https://resume-radar.streamlit.app) · [Report a bug](https://github.com/MusukulaSriCharanReddy/resume-radar/issues/new?template=bug_report.yml) · [Request a feature](https://github.com/MusukulaSriCharanReddy/resume-radar/issues/new?template=feature_request.yml)

<img src="docs/hero.png" alt="Resume Radar home page" width="900" />

</div>

---

## Why Resume Radar?

Most students send the same resume to every job and never hear back. Recruiters and applicant tracking systems look for the job's own skills and wording, and for bullets that show results. Resume Radar shows you exactly where you fall short for **one specific job**, so you can tailor your resume in minutes.

- 🐍 **Pure Python.** The engine is plain, readable Python with no AI and no network calls. The web app is [Streamlit](https://streamlit.io). If you know Python, you can contribute.
- 🔒 **Private by design.** No sign-up, no database, no tracking. Your resume is read in memory to score it and never saved. Run it locally and it never leaves your computer.
- 🎯 **Job-specific.** Separates *required* skills from *nice to have*, and understands aliases (`k8s` is Kubernetes, `ReactJS` is React).
- 🛠️ **Fixes, not just a number.** Every gap becomes a concrete, ranked fix, with rewrites for weak bullets.
- 📄 **Reads PDF and DOCX.** Or just paste text.
- 🎓 **Student mode.** Spots when you are still studying and gives credit for projects and internships, with fixes made for a first job.
- 🧭 **Reality check.** Not just "does my resume match today", but "will I still be ready in a few years": field outlook from the U.S. Bureau of Labor Statistics and future skills from the World Economic Forum, NACE, Stack Overflow and LinkedIn, every claim linked to its source.
- 🤖 **Optional AI coach.** Off by default. Bring your own Anthropic API key to get a personal 90-day plan; nothing is sent until you turn it on and agree.
- 🔍 **Explainable.** Plain rules you can read in [`resume_radar/engine`](resume_radar/engine), not a black box.
- ⚡ **Instant and offline.** A scan takes milliseconds.
- 🧑‍💻 **Has a CLI too.** Score resumes from your terminal or in scripts.

<div align="center">
<img src="docs/results.png" alt="Score readout with radar chart" width="49%" />
<img src="docs/fixes.png" alt="Ranked fix cards" width="49%" />
</div>

## Quick start

### Use it online

Open **[resume-radar.streamlit.app](https://resume-radar.streamlit.app)**, click **Use the sample resume**, pick a sample job, and press **Run the scan**.

### Run it on your computer

You need [Python](https://www.python.org/downloads/) 3.10 or newer.

```bash
git clone https://github.com/MusukulaSriCharanReddy/resume-radar.git
cd resume-radar
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
streamlit run streamlit_app.py
```

The app opens at http://localhost:8501.

### Use the CLI

```bash
pip install -e .
resume-radar examples/resume.txt examples/job-frontend-intern.txt
resume-radar my-resume.pdf job.txt --json      # machine-readable output
```

No install? `python -m resume_radar examples/resume.txt examples/job-frontend-intern.txt` works from the repo folder too.

```
  RESUME RADAR  57/100  Fair match

  Skills match       ██████████░░░░░░░░░░   17/35  7 of 16 skills from the job found
  Keyword coverage   ████████░░░░░░░░░░░░ 10.4/25  5 of 12 key terms covered
  Impact             ███████████░░░░░░░░░  7.9/15  5 of 11 bullets have numbers, 6 start with a strong verb
  ...
  HIGH  Add 6 required skills you actually have
        → CSS, HTML, REST APIs, Code Review, Communication, Collaboration
```

### Use it from Python

```python
from resume_radar import analyze, reality_check

result = analyze(resume_text, job_text)
print(result.score, result.verdict)
for fix in result.suggestions:
    print(fix.severity, fix.title)

future = reality_check(resume_text, job_text, result.score)
print(future.readiness, future.headline)
```

## How the score works

The score is out of 100 and made of six signals. Each one maps to something you can fix.

| Signal | Points | What it checks |
| --- | ---: | --- |
| **Skills match** | 35 | Skills from the job post found in your resume. Required skills count double compared with nice-to-haves, and skills the post repeats count a bit more. |
| **Keyword coverage** | 25 | The job's most important non-skill terms (like *dashboards*, *payments*, *accessible*). Taken from the post's bullet points, ignoring the company name and filler words. |
| **Impact** | 15 | Share of bullets with numbers (aim for 60%+) and that start with a strong action verb. Weak openers such as "Responsible for" cost points. |
| **Structure** | 10 | Email, phone, Experience or Projects, Education, Skills, and real bullet points. |
| **Clarity** | 10 | Length (350 to 700 words is ideal for one page), no "I/me/my", no buzzwords, no overlong bullets. |
| **Experience** | 5 | Years from your dated roles compared with "X+ years" in the post. Full marks if the post asks for none. |

**Verdicts:** 80+ Strong match · 65+ Good match · 45+ Fair match · below 45 Needs work.

> Resume Radar is an honest estimate, not a copy of any company's applicant tracking system. Never add a skill you cannot talk about in an interview.

## Reality check (v2)

A match score tells you how you look for this job **today**. The reality check looks ahead.

1. **Field outlook.** Resume Radar works out the field from the job post (software, data, ML/AI, security, design, business or support) and shows its projected growth, median pay and how AI is changing it.
2. **Future skills.** Eight skills that research says are growing fastest, such as AI literacy, checking AI output, data literacy and security. For each one you see whether your resume already shows it, why it matters (with a citation) and a first step you can take this week.
3. **Readiness.** A second score for future skills, so you can see whether you are *future ready*, *strong today*, *building* or *early*.
4. **AI coach (opt-in).** If you want a deeper, personal read, you can send your resume to Anthropic's Claude API with **your own key**. It returns an honest verdict, gaps, a 90-day plan, project ideas and bullet rewrites, grounded in the same cited data. Email and phone are removed first by default, and the key is used for that one request and never stored.

All figures live in [`resume_radar/data/outlook.py`](resume_radar/data/outlook.py) with the source and the date we checked it. See **[docs/SOURCES.md](docs/SOURCES.md)** for the full list and how to update it.

> The outlook data is U.S.-based (BLS) plus global surveys (WEF, Stack Overflow, LinkedIn). Help adding other countries is very welcome.

<div align="center">
<img src="docs/reality.png" alt="Reality check with field outlook and future skills" width="900" />
</div>

## Tech stack

| Area | Tools |
| --- | --- |
| Engine | Plain Python 3.10+ (standard library only: `re`, `dataclasses`) |
| Web app | [Streamlit](https://streamlit.io), with a custom dark theme, SVG score ring and radar chart |
| Files | [pypdf](https://pypdf.readthedocs.io) for PDF, [python-docx](https://python-docx.readthedocs.io) for DOCX |
| CLI | `argparse`, installed as the `resume-radar` command |
| AI (opt-in) | [Anthropic Python SDK](https://github.com/anthropics/anthropic-sdk-python), called with the user's own key |
| Quality | [pytest](https://pytest.org) and [Ruff](https://docs.astral.sh/ruff/) in GitHub Actions |

## Project structure

```
resume_radar/
  engine/          The scoring engine. Pure Python, no network. Start here.
    skills.py      Skills dictionary (name, category, aliases)
    lexicon.py     Action verbs, weak openers, buzzwords, section headings
    analyze.py     Parsing, matching, scoring and suggestions
    reality.py     Reality check: field outlook and future skills
    text.py        Text helpers (normalising, term matching, stemming)
    models.py      The result shapes (dataclasses)
  data/            Cited outlook data (outlook.py) and sample inputs (samples.py)
  web/             HTML, SVG and CSS pieces for the Streamlit app
  files.py         PDF / DOCX / TXT reading
  report.py        Markdown report export
  ai_coach.py      Opt-in AI coach
  cli.py           Command-line interface
streamlit_app.py   The web app
tests/             pytest tests
examples/          Sample inputs for the CLI
```

## Roadmap

Ideas we would love help with. Comment on an issue or open one to claim it.

- [ ] Highlight matched and missing terms directly in the resume text
- [ ] Side-by-side "before and after" when you rescan
- [ ] More skill packs: finance, healthcare, marketing, mechanical and civil engineering
- [ ] Translations of the interface
- [ ] Job post import from a pasted URL (opt-in)
- [x] Optional, opt-in AI coach using your own API key (v2)
- [ ] Outlook data for more countries (India, UK, EU, Canada and others)
- [ ] A yearly refresh of the cited sources
- [ ] Browser extension that scores the job post you are viewing
- [ ] A light theme for the web app
- [ ] Publish the package on PyPI so `pip install resume-radar` just works

## Contributing

Contributions of every size are welcome, and this is a great first open source project. If you know basic Python, you can help. Adding a skill to the dictionary takes about ten minutes. Start with **[CONTRIBUTING.md](CONTRIBUTING.md)**, then grab a [good first issue](https://github.com/MusukulaSriCharanReddy/resume-radar/labels/good%20first%20issue).

Please read our [Code of Conduct](CODE_OF_CONDUCT.md) before taking part. To report a security issue, see [SECURITY.md](SECURITY.md).

## Privacy

Resume Radar has no database, no accounts and no analytics. Uploaded files are read in memory to pull out the text, and nothing is written to disk or logged. When you run it on your own computer, your resume never leaves it. On the hosted demo, your text is sent to the app's server only to be scored and is gone when you close the tab.

The AI coach is the only feature that sends your text to another service, and only when you turn it on, enter your own key and tick the consent box. Your resume and the job post then go to Anthropic's API, never to us. Contributions that store or send user data anywhere else, or without clear opt-in, will not be accepted.

## License

[MIT](LICENSE) © Musukula Sri Charan Reddy and Resume Radar contributors.

<div align="center">

If Resume Radar helped you, please ⭐ the repo and share it with a friend who is job hunting.

</div>
