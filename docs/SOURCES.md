# Data sources and method

Resume Radar's reality check only states facts it can point to. Every number shown in the app or sent to the optional AI coach comes from [`resume_radar/data/outlook.py`](../resume_radar/data/outlook.py), where each source has a link and the date we last checked it.

## Sources (checked 2026-12-17)

| Source | What we use it for |
| --- | --- |
| [World Economic Forum, The Future of Jobs Report 2025](https://www.weforum.org/publications/the-future-of-jobs-report-2025/) | Which skills are growing fastest to 2030 (AI and big data, networks and cybersecurity, technological literacy, creative thinking, resilience and curiosity), the share of skills expected to change, and net job creation (170M new, 92M displaced). |
| [U.S. Bureau of Labor Statistics, Occupational Outlook Handbook](https://www.bls.gov/ooh/) | Projected job growth (2025–35) and median pay (May 2025) for each field. |
| [BLS, Artificial intelligence, information technology, and employment, 2024–34](https://www.bls.gov/opub/ted/2026/artificial-intelligence-information-technology-and-employment-2024-34.htm) | How AI is expected to affect jobs such as customer service. |
| [NACE, Job Outlook 2026 Spring Update](https://naceweb.org/about-us/press/2026/the-high-impact-skills-college-students-should-showcase-on-their-resumes) | What employers look for on student resumes: internships, teamwork, problem solving and communication. |
| [Stack Overflow, 2025 Developer Survey: AI](https://survey.stackoverflow.co/2025/ai) | How developers use and distrust AI tools, which is why "checking AI output" is a future skill. |
| [LinkedIn, Skills on the Rise 2026](https://news.linkedin.com/2026/Skills-on-the-rise-2026) | Fast-rising skills such as prompt engineering, working with LLMs and cross-functional collaboration. |

## How the reality check works

1. **Field.** `detect_role` in [`resume_radar/engine/reality.py`](../resume_radar/engine/reality.py) reads the job title and text and picks the closest field.
2. **Future skills.** Each future skill has a list of resume phrases that show it (`detect`). We look for them in your resume, and skills the field depends on most count double.
3. **Readiness** is the weighted share of future skills your resume shows. Together with the match score it places you in one of four groups: future ready, strong today, building or early.
4. **AI coach (opt-in).** The same data is placed in the model's instructions, and the model is told not to invent statistics or add skills you do not have.

## Limits

- Pay and growth numbers are U.S. figures. They show direction, not a promise.
- Surveys describe trends across many people. Your path can differ.
- Phrase matching can miss skills you describe in unusual words. If it does, please open an issue.

## Adding or refreshing a source

1. Use a primary source: a government agency, a research body, or the original survey. Avoid blog posts that quote other sources.
2. Add it to `SOURCES` in `outlook.py` with `title`, `publisher`, `year`, `url` and the date you checked it in `checked`.
3. Reference it by `id` in the `evidence` of a future skill or in a role outlook. Quote the fact in plain words and keep the number exactly as the source gives it.
4. Run `pytest`. The tests check that every reference points to a real source and every link uses https.
5. In your pull request, paste the sentence from the source that supports each new number.
