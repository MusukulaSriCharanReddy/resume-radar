"""Parse a resume and a job description, score the match, and suggest fixes.

Everything here is deterministic and runs offline: no network calls and no AI
model. That keeps it fast, private, and easy for contributors to reason about.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, replace
from datetime import date

from .lexicon import ACTION_VERBS, BUZZWORDS, SECTION_HEADERS, WEAK_OPENERS
from .models import (
    AnalysisResult,
    AreaScore,
    BulletReview,
    Importance,
    KeywordHit,
    SkillHit,
    Stats,
    StudentSignals,
    Suggestion,
)
from .skills import SKILLS, SKILLS_BY_NAME, Skill
from .text import (
    JD_NOISE,
    STOPWORDS,
    clean_text,
    count_term,
    fmt_num,
    round_half_up,
    stem,
    word_count,
    words,
)

BULLET_MARK = re.compile(r"^\s*(?:[•●▪■‣◦·○◆►✓➢➤*\-]|\d{1,2}[.)])\s+")

# --------------------------------------------------------------------------
# Job description parsing
# --------------------------------------------------------------------------

PREFERRED_HEADER = re.compile(
    r"(nice[\s-]to[\s-]have|preferred|bonus|good[\s-]to[\s-]have|desirable|optional|pluses|extra credit)",
    re.IGNORECASE,
)
REQUIRED_HEADER = re.compile(
    r"(requirement|qualification|must[\s-]have|what you'?ll (need|bring)|who you are|responsibilit"
    r"|what you'?ll do|about the role|skills)",
    re.IGNORECASE,
)
PREFERRED_INLINE = re.compile(
    r"(nice[\s-]to[\s-]have|is a (big )?plus|\ba plus\b|bonus|preferred|good[\s-]to[\s-]have|desirable|ideally)",
    re.IGNORECASE,
)


@dataclass
class JdLine:
    text: str
    importance: Importance


def _looks_like_header(line: str) -> bool:
    t = line.strip()
    if not t or re.match(r"^[-•*●▪‣◦·]", t):
        return False
    if t.endswith(":") and len(t.split()) <= 8:
        return True
    return len(t.split()) <= 5 and not re.search(r"[.,;]$", t) and bool(re.match(r"^[A-Z]", t))


def split_job_description(jd: str) -> list[JdLine]:
    """Tag each line of the job post as required or nice to have."""
    out: list[JdLine] = []
    mode: Importance = "required"
    for raw in clean_text(jd).split("\n"):
        text = raw.strip()
        if not text:
            continue
        if _looks_like_header(text):
            if PREFERRED_HEADER.search(text):
                mode = "preferred"
            elif REQUIRED_HEADER.search(text):
                mode = "required"
        importance: Importance = "preferred" if PREFERRED_INLINE.search(text) else mode
        out.append(JdLine(text, importance))
    return out


def count_skill(text: str, skill: Skill) -> int:
    """How many times any spelling of ``skill`` appears in ``text``."""
    return sum(count_term(text, term, cs) for term, cs in skill.variants())


def extract_skills(jd: str) -> list[SkillHit]:
    """Find every dictionary skill the job description mentions."""
    lines = split_job_description(jd)
    hits: list[SkillHit] = []
    for skill in SKILLS:
        jd_count = 0
        importance: Importance | None = None
        for line in lines:
            c = count_skill(line.text, skill)
            if c > 0:
                jd_count += c
                if importance != "required":
                    importance = line.importance
        if jd_count > 0 and importance:
            hits.append(SkillHit(skill.name, skill.category, importance, jd_count))
    return hits


def _skill_word_set(skills: list[SkillHit]) -> set[str]:
    """Words covered by a detected skill, so keywords do not repeat them."""
    out: set[str] = set()
    for hit in skills:
        skill = SKILLS_BY_NAME.get(hit.name)
        if not skill:
            continue
        for term, _ in skill.variants():
            out.update(stem(w) for w in words(term))
    return out


@dataclass
class Keyword:
    term: str
    jd_count: int


def extract_keywords(jd: str, skills: list[SkillHit], limit: int = 12) -> list[Keyword]:
    """Pick the most important non-skill terms in the job description.

    These are domain words like "payments", "onboarding" or "forecasting" that a
    recruiter would scan for.
    """
    skip = _skill_word_set(skills)
    lines = [line.strip() for line in clean_text(jd).split("\n") if line.strip()]
    title_line, rest = (lines[0], lines[1:]) if lines else ("", [])

    # The company name usually follows a dash or "at" in the first line.
    parts = re.split(r"\s+(?:-|\||@|at)\s+", title_line)
    company = parts[1] if len(parts) > 1 else ""
    skip.update(stem(w) for w in words(company))
    title = title_line.replace(company, "", 1) if company else title_line

    # Prefer bullet points: intros are full of marketing copy, bullets hold the job.
    bullet_lines = [line for line in rest if BULLET_MARK.search(line)]
    body = bullet_lines if len(bullet_lines) >= 4 else rest
    tokens = words("\n".join([title, *body]))

    def usable(w: str) -> bool:
        return (
            len(w) >= 3
            and not re.search(r"\d", w)
            and w not in STOPWORDS
            and w not in JD_NOISE
            and stem(w) not in skip
            and bool(re.fullmatch(r"[a-z][a-z\-]*[a-z]", w))
        )

    # Single words, grouped by stem. Remember the spelling used most often.
    counts: dict[str, dict] = {}
    for i, w in enumerate(tokens):
        if not usable(w):
            continue
        key = stem(w)
        if key in JD_NOISE:
            continue
        entry = counts.setdefault(key, {"count": 0, "first": i, "forms": {}})
        entry["count"] += 1
        entry["forms"][w] = entry["forms"].get(w, 0) + 1

    # Two-word phrases that repeat ("customer experience", "data quality").
    bigrams: dict[str, dict] = {}
    for i in range(len(tokens) - 1):
        a, b = tokens[i], tokens[i + 1]
        if not usable(a) or not usable(b):
            continue
        entry = bigrams.setdefault(f"{a} {b}", {"count": 0, "first": i})
        entry["count"] += 1

    ranked: list[tuple[str, int, int, float]] = []  # term, count, first position, weight
    for phrase, e in bigrams.items():
        if e["count"] >= 2:
            ranked.append((phrase, e["count"], e["first"], e["count"] * 1.6))
    in_bigram = {stem(w) for term, *_ in ranked for w in term.split(" ")}
    for key, e in counts.items():
        if key in in_bigram and e["count"] <= 2:
            continue
        form = max(e["forms"].items(), key=lambda kv: kv[1])[0]
        ranked.append((form, e["count"], e["first"], float(e["count"])))

    ranked.sort(key=lambda r: (-r[3], r[2]))
    return [Keyword(term, count) for term, count, _, _ in ranked[:limit]]


_YEARS_RE = re.compile(
    r"(\d{1,2})\s*\+?\s*(?:-|to)?\s*(?:\d{1,2}\s*)?\+?\s*(?:years?|yrs)\b[^.\n]{0,60}?"
    r"(experience|exp\b|working|professional|industry|building|developing)",
    re.IGNORECASE,
)
_YEARS_PLUS_RE = re.compile(r"\b(\d{1,2})\s*\+\s*(?:years?|yrs)\b", re.IGNORECASE)


def required_years(jd: str) -> int | None:
    """Read "3+ years of experience" as 3. Returns None when no requirement is stated."""
    text = clean_text(jd)
    found = [int(m.group(1)) for m in _YEARS_RE.finditer(text)]
    # "5+ years" on its own is still a clear requirement.
    found += [int(m.group(1)) for m in _YEARS_PLUS_RE.finditer(text)]
    found = [n for n in found if 0 < n < 30]
    return min(found) if found else None


# --------------------------------------------------------------------------
# Resume parsing
# --------------------------------------------------------------------------


@dataclass
class ResumeLine:
    text: str
    section: str | None
    bullet: bool


def _header_for(line: str) -> str | None:
    t = re.sub(r"[:\-–|]+$", "", line.strip()).strip()
    if not t or len(t.split()) > 5:
        return None
    for key, pattern in SECTION_HEADERS.items():
        if pattern.search(t):
            return key
    return None


def parse_resume(resume: str) -> tuple[list[ResumeLine], list[str]]:
    """Split a resume into lines tagged with their section. Returns (lines, sections found)."""
    lines: list[ResumeLine] = []
    sections: list[str] = []
    current: str | None = None
    for raw in clean_text(resume).split("\n"):
        text = raw.strip()
        if not text:
            continue
        header = _header_for(text)
        if header:
            current = header
            if header not in sections:
                sections.append(header)
            continue
        bullet = bool(BULLET_MARK.search(text))
        body = BULLET_MARK.sub("", text, count=1).strip()
        prev = lines[-1] if lines else None
        # PDF extraction often wraps a bullet onto the next line. Glue it back on.
        if not bullet and prev and prev.bullet and re.match(r"^[a-z(&,]", body):
            prev.text = f"{prev.text} {body}"
            continue
        lines.append(ResumeLine(body, current, bullet))
    return lines, sections


def _pick_bullets(lines: list[ResumeLine]) -> list[str]:
    marked = [line.text for line in lines if line.bullet and word_count(line.text) >= 4]
    if len(marked) >= 3:
        return marked
    # No bullet symbols survived (common with PDFs). Use sentence-like lines from
    # the experience, projects and leadership sections instead.
    return [
        line.text
        for line in lines
        if line.section in ("experience", "projects", "leadership")
        and word_count(line.text) >= 6
        and not re.fullmatch(r"\S+@\S+", line.text)
    ]


_MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
_MONTH_RE = "jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec"
_RANGE_RE = re.compile(
    rf"(?:({_MONTH_RE})[a-z]*\.?\s+)?((?:19|20)\d{{2}})\s*(?:-|to|until)\s*"
    rf"(?:(?:({_MONTH_RE})[a-z]*\.?\s+)?((?:19|20)\d{{2}})|(present|current|now|today|ongoing))",
    re.IGNORECASE,
)


def _month_index(month: str | None) -> int:
    return _MONTHS.index(month[:3].lower()) if month else 0


def estimate_years(lines: list[ResumeLine], today: date | None = None) -> float:
    """Rough years of work experience from date ranges outside the education section."""
    today = today or date.today()
    months = 0
    text = "\n".join(line.text for line in lines if line.section not in ("education", "certifications"))
    for m in _RANGE_RE.finditer(text):
        start_month, start_year, end_month, end_year, ongoing = m.groups()
        start = int(start_year) * 12 + _month_index(start_month)
        if ongoing:
            end = today.year * 12 + today.month - 1
        else:
            end = int(end_year) * 12 + (_month_index(end_month) if end_month else 11)
        span = end - start
        if 0 < span < 12 * 40:
            months += span
    return round_half_up(months / 12, 1)


# --------------------------------------------------------------------------
# Bullet review
# --------------------------------------------------------------------------

_NUMBER_RE = re.compile(
    r"(\d|%|\$|€|£|₹|\b(one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|million"
    r"|billion|dozen|double|doubled|tripled|halved)\b)",
    re.IGNORECASE,
)

_IRREGULAR = {
    "studying": "studied",
    "building": "built",
    "writing": "wrote",
    "running": "ran",
    "leading": "led",
    "making": "made",
    "teaching": "taught",
    "getting": "got",
    "setting": "set",
    "bringing": "brought",
    "thinking": "thought",
    "doing": "did",
    "giving": "gave",
    "taking": "took",
    "finding": "found",
    "selling": "sold",
    "speaking": "spoke",
    "planning": "planned",
    "shipping": "shipped",
    "mapping": "mapped",
    "debugging": "debugged",
    "cutting": "cut",
}

RESULT_HINT = ", [result: how many / how much / how fast]"


def past_tense(gerund: str) -> str:
    """Turn "updating" into "Updated". Small rules plus a table of irregular verbs."""
    g = gerund.lower()
    out = _IRREGULAR.get(g)
    if not out:
        # The -ing form already drops a final "e" and doubles consonants, so
        # "updat-ing" becomes "updat-ed" and "plann-ing" becomes "plann-ed".
        base = g[:-3]
        if re.search(r"[^aeiou]y$", base):
            out = base[:-1] + "ied"
        elif base.endswith("ee"):
            out = base + "d"
        else:
            out = base + "ed"
    return out[:1].upper() + out[1:]


def review_bullet(text: str) -> BulletReview:
    """Check one bullet for numbers, a strong opening verb and length, and suggest a rewrite."""
    clean = re.sub(r"^[^A-Za-z]+", "", text)
    first_word = clean.split()[0] if clean.split() else ""
    first = re.sub(r"[^a-z]", "", first_word.lower())
    weak = next((w for w in WEAK_OPENERS if w.pattern.search(clean)), None)
    quantified = bool(_NUMBER_RE.search(text))
    strong_verb = first in ACTION_VERBS
    too_long = word_count(text) > 35

    rewrite: str | None = None
    if weak:
        rest = weak.pattern.sub("", clean, count=1).strip()
        parts = rest.split() or [""]
        nxt, tail = parts[0], parts[1:]
        if re.fullmatch(r"[a-z]{3,}ing", nxt, re.IGNORECASE):
            rewrite = " ".join([past_tense(nxt), *tail])
        else:
            rewrite = f"{weak.try_instead[0]} {rest}"
        rewrite = re.sub(r"[.;]$", "", re.sub(r"\s+", " ", rewrite))
        if not quantified:
            rewrite += RESULT_HINT
    elif not quantified:
        rewrite = re.sub(r"[.;]$", "", clean) + RESULT_HINT

    return BulletReview(
        text=text,
        quantified=quantified,
        strong_verb=strong_verb,
        too_long=too_long,
        weak_opener=weak.label if weak else None,
        rewrite=rewrite,
    )


# --------------------------------------------------------------------------
# Student detection
# --------------------------------------------------------------------------


def detect_student(resume: str, sections: list[str], today: date | None = None) -> StudentSignals:
    """Guess whether the resume belongs to a student, and say why."""
    today = today or date.today()
    text = clean_text(resume)
    signals: list[str] = []
    i = re.IGNORECASE
    if re.search(r"\b(expected|anticipated)\b[^\n]{0,25}\b(19|20)\d{2}\b", text, i):
        signals.append("expected graduation date")
    if re.search(
        r"\b(currently pursuing|pursuing (a|an|my)?\s*(b|m|bachelor|master|degree)|undergraduate|candidate for"
        r"|class of (19|20)\d{2}|final[- ]year|sophomore|junior year|senior year|freshman)\b",
        text,
        i,
    ):
        signals.append("studying now")
    grad_years = [int(m.group(1)) for m in re.finditer(r"\b(?:19|20)\d{2}\s*(?:-|to)\s*((?:19|20)\d{2})\b", text)]
    if "education" in sections and any(y >= today.year for y in grad_years):
        signals.append("graduation year ahead")
    has_gpa = bool(re.search(r"\b(c?gpa|grade point average|cgpa)\b", text, i))
    has_coursework = bool(re.search(r"\b(relevant\s+)?coursework\b|\bcourses?:", text, i))
    has_internship = bool(re.search(r"\bintern(ship)?s?\b|\bco-?op\b", text, i))
    has_project_links = bool(
        re.search(
            r"(github\.com/[\w-]+/[\w.-]+|https?://|\b[\w-]+\.(dev|app|io|vercel\.app|netlify\.app|github\.io)\b)",
            text,
            i,
        )
    )
    has_activities = (
        "leadership" in sections
        or "achievements" in sections
        or bool(re.search(r"\b(hackathon|club|society|chapter|volunteer|competition|olympiad|ctf)\b", text, i))
    )
    if has_coursework:
        signals.append("coursework listed")
    if has_gpa and signals:
        signals.append("GPA listed")
    return StudentSignals(
        is_student=any(s != "GPA listed" for s in signals),
        signals=signals,
        has_internship=has_internship,
        has_project_links=has_project_links,
        has_coursework=has_coursework,
        has_gpa=has_gpa,
        has_activities=has_activities,
    )


# --------------------------------------------------------------------------
# Scoring
# --------------------------------------------------------------------------

TECH_CATEGORIES = {"language", "frontend", "backend", "data", "ml", "cloud", "devops", "database", "mobile", "testing"}
SEVERITY_ORDER = {"high": 0, "medium": 1, "low": 2}


def verdict_for(score: float) -> str:
    if score >= 80:
        return "Strong match"
    if score >= 65:
        return "Good match"
    if score >= 45:
        return "Fair match"
    return "Needs work"


def _round1(n: float) -> float:
    return round_half_up(n, 1)


def _short_list(items: list[str], limit: int = 6) -> list[str]:
    return items if len(items) <= limit else [*items[:limit], f"+{len(items) - limit} more"]


def _plural(n: int, one: str, many: str) -> str:
    return one if n == 1 else many


def analyze(
    resume_text: str, jd_text: str, *, today: date | None = None, student: bool | None = None
) -> AnalysisResult:
    """Score a resume against a job description.

    ``today`` pins the date used for date math (handy in tests). ``student``
    forces student mode on or off; leave it as None to detect it.
    """
    resume = clean_text(resume_text)
    jd = clean_text(jd_text)
    lines, sections = parse_resume(resume)
    detected = detect_student(resume, sections, today)
    stu = replace(detected, is_student=detected.is_student if student is None else student)

    # ---- Skills -----------------------------------------------------------
    outside_skills = "\n".join(line.text for line in lines if line.section != "skills")
    skills = extract_skills(jd)
    for s in skills:
        s.resume_count = count_skill(resume, SKILLS_BY_NAME[s.name])
    listed_only = [
        s
        for s in skills
        if s.resume_count > 0 and "skills" in sections and count_skill(outside_skills, SKILLS_BY_NAME[s.name]) == 0
    ]

    def weight_of(s: SkillHit) -> float:
        return (1 if s.importance == "required" else 0.5) * (1 + min(s.jd_count - 1, 2) * 0.25)

    total_weight = sum(weight_of(s) for s in skills)
    got_weight = sum(weight_of(s) for s in skills if s.resume_count > 0)

    # ---- Keywords ---------------------------------------------------------
    resume_stems = {stem(w) for w in words(resume)}
    keywords = [
        KeywordHit(k.term, k.jd_count, all(stem(w) in resume_stems for w in k.term.split(" ")))
        for k in extract_keywords(jd, skills)
    ]
    # When the post gives us nothing to match on one side, borrow the other side's ratio.
    # When it gives us nothing at all, award nothing rather than free points.
    raw_skill = got_weight / total_weight if total_weight > 0 else None
    raw_kw = sum(k.found for k in keywords) / len(keywords) if keywords else None
    kw_ratio = raw_kw if raw_kw is not None else (raw_skill if raw_skill is not None else 0)
    skill_ratio = raw_skill if raw_skill is not None else (raw_kw if raw_kw is not None else 0)

    # ---- Bullets ----------------------------------------------------------
    bullets = [review_bullet(b) for b in _pick_bullets(lines)]
    quantified = sum(b.quantified for b in bullets)
    strong = sum(b.strong_verb for b in bullets)
    weak = [b for b in bullets if b.weak_opener]
    long = [b for b in bullets if b.too_long]

    # ---- Contact and sections ---------------------------------------------
    has_email = bool(re.search(r"[\w.+-]+@[\w-]+\.[\w.]+", resume))
    has_phone = bool(re.search(r"(\+?\d[\d\s().-]{8,}\d)", resume))
    has_linkedin = bool(re.search(r"linkedin", resume, re.IGNORECASE))
    has_github = bool(re.search(r"github", resume, re.IGNORECASE))
    has_work_or_projects = "experience" in sections or "projects" in sections

    # ---- Clarity ----------------------------------------------------------
    resume_words = word_count(resume)
    pronouns = len(re.findall(r"\b(?:I|me|my|myself)\b", resume))
    buzz = [b for b in BUZZWORDS if count_term(resume, b) > 0]

    # ---- Experience -------------------------------------------------------
    req_years = required_years(jd)
    years = estimate_years(lines, today)

    # ---- Area scores ------------------------------------------------------
    areas: list[AreaScore] = []
    found_skills = sum(1 for s in skills if s.resume_count > 0)
    found_keywords = sum(k.found for k in keywords)
    if skills:
        skills_note = f"{found_skills} of {len(skills)} skills from the job found"
    elif keywords:
        skills_note = "No known skills detected in the job post, so this follows keyword match"
    else:
        skills_note = "No skills or key terms found in the job post"
    areas.append(AreaScore("skills", "Skills match", _round1(35 * skill_ratio), 35, skills_note))

    areas.append(
        AreaScore(
            "keywords",
            "Keyword coverage",
            _round1(25 * kw_ratio),
            25,
            f"{found_keywords} of {len(keywords)} key terms covered"
            if keywords
            else "No key terms found in the job post. Paste the full description for a better read",
        )
    )

    impact_pts = 0.0
    if bullets:
        q = min(1, quantified / len(bullets) / 0.6)
        v = min(1, strong / len(bullets) / 0.8)
        impact_pts = 15 * (0.6 * q + 0.4 * v) - min(3, len(weak) * 0.75)
    areas.append(
        AreaScore(
            "impact",
            "Impact",
            _round1(max(0, impact_pts)),
            15,
            f"{quantified} of {len(bullets)} bullets have numbers, {strong} start with a strong verb"
            if bullets
            else "No bullet points found",
        )
    )

    structure_pts = (
        (2 if has_email else 0)
        + (1 if has_phone else 0)
        + (2 if has_work_or_projects else 0)
        + (2 if "education" in sections else 0)
        + (2 if "skills" in sections else 0)
        + (1 if len(bullets) >= 3 else 0)
    )
    areas.append(AreaScore("structure", "Structure", structure_pts, 10, f"{len(sections)} sections detected"))

    clarity_pts = 10.0
    clarity_pts -= min(3, pronouns * 0.5)
    clarity_pts -= min(2, len(buzz) * 0.5)
    clarity_pts -= min(2, len(long) * 0.5)
    if resume_words < 200:
        clarity_pts -= 3
    elif resume_words > 1000:
        clarity_pts -= 2
    areas.append(AreaScore("clarity", "Clarity", _round1(max(0, clarity_pts)), 10, f"{resume_words} words"))

    # Students: internships and real projects stand in for years when the post
    # asks for little experience.
    student_credit = 1 if stu.is_student and (stu.has_internship or "projects" in sections) else 0
    effective_years = max(years, student_credit * req_years) if req_years is not None and req_years <= 2 else years
    exp_pts = 5 if req_years is None else 5 * min(1, effective_years / req_years)
    if req_years is None:
        exp_note = "No minimum years stated"
    elif effective_years > years:
        exp_note = f"Asks for {req_years}+ years; your internships and projects count as a student"
    else:
        exp_note = f"Asks for {req_years}+ years, found about {fmt_num(years)}"
    areas.append(AreaScore("experience", "Experience", _round1(exp_pts), 5, exp_note))

    score = int(max(0, min(100, round_half_up(sum(a.score for a in areas)))))

    # ---- Suggestions ------------------------------------------------------
    suggestions: list[Suggestion] = []
    add = suggestions.append
    missing_req = [s for s in skills if s.importance == "required" and s.resume_count == 0]
    missing_pref = [s for s in skills if s.importance == "preferred" and s.resume_count == 0]
    missing_kw = [k for k in keywords if not k.found]

    if not has_email:
        add(
            Suggestion(
                "no-email",
                "high",
                "structure",
                "Add an email address",
                "We could not find an email. Put your email and phone at the very top so a recruiter can reach you.",
            )
        )
    if missing_req:
        n = len(missing_req)
        add(
            Suggestion(
                "missing-required",
                "high",
                "skills",
                f"Add {n} required {_plural(n, 'skill', 'skills')} you actually have",
                "The job lists these as requirements and your resume never mentions them. If you have used them, "
                "name them inside a bullet that shows where and how. Never add a skill you cannot talk about in an interview.",
                _short_list([s.name for s in missing_req], 10),
            )
        )
    if bullets and quantified / len(bullets) < 0.6:
        ratio = quantified / len(bullets)
        add(
            Suggestion(
                "quantify",
                "high" if ratio < 0.3 else "medium",
                "impact",
                "Put numbers on your results",
                f"Only {quantified} of {len(bullets)} bullets include a number. Add scale or outcome: users served, "
                "% faster, hours saved, rank, grade, team size.",
                [b.rewrite for b in bullets if not b.quantified and b.rewrite and not b.weak_opener][:3],
            )
        )
    if not has_work_or_projects:
        add(
            Suggestion(
                "no-experience",
                "high",
                "structure",
                "Add an Experience or Projects section",
                "We could not find either heading. Students: a Projects section with 2 to 3 strong projects counts. "
                'Use a clear heading such as "Experience" or "Projects".',
            )
        )
    if not bullets:
        add(
            Suggestion(
                "no-bullets",
                "high",
                "impact",
                "Write your experience as bullet points",
                "Short bullets that start with a verb and end with a result are far easier to skim than paragraphs.",
            )
        )
    if weak:
        n = len(weak)
        add(
            Suggestion(
                "weak-openers",
                "medium",
                "impact",
                "Swap weak openers for action verbs",
                f'{n} {_plural(n, "bullet starts", "bullets start")} with phrases like "{weak[0].weak_opener}". '
                "Lead with what you did.",
                [b.rewrite or b.text for b in weak[:3]],
            )
        )
    if missing_kw and keywords:
        add(
            Suggestion(
                "missing-keywords",
                "medium" if len(missing_kw) / len(keywords) > 0.5 else "low",
                "keywords",
                "Mirror the job post’s language",
                "These terms come up in the job post but not in your resume. Where they honestly describe your work, "
                "use the same words, because recruiters and ATS filters scan for them.",
                _short_list([k.term for k in missing_kw], 10),
            )
        )
    if missing_pref:
        add(
            Suggestion(
                "missing-preferred",
                "medium",
                "skills",
                "Mention nice-to-have skills if they apply",
                "These are listed as preferred. They will not sink you, but each one you can show helps you stand out.",
                _short_list([s.name for s in missing_pref]),
            )
        )
    if listed_only:
        add(
            Suggestion(
                "show-dont-list",
                "low",
                "skills",
                "Show skills in action, not only in a list",
                "These appear only in your skills section. Add each one to a bullet that proves it, "
                'for example "Built a dashboard in Tableau that…".',
                _short_list([s.name for s in listed_only]),
            )
        )
    if req_years is not None and effective_years < req_years:
        add(
            Suggestion(
                "experience-gap",
                "medium" if years < req_years / 2 else "low",
                "experience",
                f"The role asks for {req_years}+ years",
                f"We estimated about {fmt_num(years)} years from your dates. Include internships, freelance work and "
                "substantial projects with dates, and make sure every role has a start and end month.",
            )
        )
    if "skills" not in sections:
        add(
            Suggestion(
                "no-skills-section",
                "medium",
                "structure",
                "Add a Skills section",
                "A short, grouped list (Languages, Frameworks, Tools) helps ATS filters and skimmers find your stack fast.",
            )
        )
    if "education" not in sections:
        add(
            Suggestion(
                "no-education",
                "medium",
                "structure",
                "Add an Education section",
                "Include your degree, school, graduation month and year, and your GPA if it is strong.",
            )
        )
    if resume_words < 200:
        add(
            Suggestion(
                "too-short",
                "medium",
                "clarity",
                "Your resume looks thin",
                f"About {resume_words} words. Aim for 350 to 700 for a one-page resume: add projects, coursework or "
                "activities with results.",
            )
        )
    elif resume_words > 1000:
        add(
            Suggestion(
                "too-long",
                "medium",
                "clarity",
                "Trim it down",
                f"About {resume_words} words. Students and early-career folks should fit on one page. "
                "Cut older or less relevant bullets first.",
            )
        )
    if bullets and strong < len(bullets) * 0.8:
        offenders = [b for b in bullets if not b.strong_verb and not b.weak_opener][:3]
        if offenders:
            add(
                Suggestion(
                    "action-verbs",
                    "low",
                    "impact",
                    "Start every bullet with a past-tense verb",
                    "Built, Led, Reduced, Shipped, Analyzed. It makes each line read as an achievement.",
                    [b.text for b in offenders],
                )
            )
    if pronouns > 0:
        add(
            Suggestion(
                "pronouns",
                "low",
                "clarity",
                "Drop “I”, “me” and “my”",
                f'Found {pronouns}. Resumes are written in implied first person: "Built X", not "I built X".',
            )
        )
    if buzz:
        add(
            Suggestion(
                "buzzwords",
                "low",
                "clarity",
                "Replace buzzwords with proof",
                "Recruiters skip these. Show the quality with an example instead of claiming it.",
                buzz,
            )
        )
    if long:
        n = len(long)
        add(
            Suggestion(
                "long-bullets",
                "low",
                "clarity",
                "Split long bullets",
                f"{n} {_plural(n, 'bullet is', 'bullets are')} over 35 words. Keep each to one or two lines.",
                [b.text[:120] + ("…" if len(b.text) > 120 else "") for b in long[:2]],
            )
        )
    is_tech = any(s.category in TECH_CATEGORIES for s in skills)
    if not has_linkedin:
        add(
            Suggestion(
                "linkedin",
                "low",
                "structure",
                "Add your LinkedIn URL",
                "Most recruiters will look you up. Make it easy with a short custom URL in your header.",
            )
        )
    if is_tech and not has_github:
        add(
            Suggestion(
                "github",
                "low",
                "structure",
                "Link your GitHub or portfolio",
                "For a technical role, a link to real code or shipped work is one of the strongest signals you can give.",
            )
        )
    if not has_phone:
        add(
            Suggestion(
                "no-phone",
                "low",
                "structure",
                "Add a phone number",
                "Some recruiters prefer a quick call to schedule interviews.",
            )
        )
    if "summary" not in sections and len(missing_req) + len(missing_kw) > 2:
        top = [s.name for s in skills if s.resume_count > 0][:3]
        add(
            Suggestion(
                "summary",
                "low",
                "keywords",
                "Consider a two-line summary tailored to this job",
                "A short summary at the top is the easiest place to echo the job title and your strongest matching skills.",
                [f"[Role] with hands-on {', '.join(top)} experience, who has [your best result]."] if top else [],
            )
        )

    if stu.is_student:
        if "projects" not in sections:
            add(
                Suggestion(
                    "student-projects",
                    "high",
                    "structure",
                    "Add a Projects section",
                    "As a student, projects are your proof. Pick 2 or 3 that use skills from this job, and give each one "
                    "a line on what you built, the tools, and a result.",
                )
            )
        if not stu.has_internship:
            add(
                Suggestion(
                    "student-internship",
                    "medium",
                    "experience",
                    "Show any internship-style experience",
                    "Employers say that between two equal candidates they overwhelmingly pick the one with an internship "
                    "(NACE Job Outlook 2026). No internship yet? Research assistant roles, freelance work, open source and "
                    "campus jobs count. List them under Experience.",
                )
            )
        if "projects" in sections and not stu.has_project_links:
            add(
                Suggestion(
                    "student-links",
                    "low",
                    "structure",
                    "Link your projects",
                    "Add a GitHub repo or live demo link next to each project so a recruiter can check your work in one click.",
                )
            )
        if not stu.has_coursework:
            add(
                Suggestion(
                    "student-coursework",
                    "low",
                    "keywords",
                    "List 3 to 5 relevant courses",
                    'A "Relevant coursework" line under Education is an easy, honest place to match words from the job post.',
                )
            )
        if not stu.has_activities:
            add(
                Suggestion(
                    "student-activities",
                    "low",
                    "structure",
                    "Add activities that show teamwork",
                    "Clubs, hackathons, volunteering or competitions show teamwork and problem solving, which employers "
                    "rank as the top skills on student resumes (NACE Job Outlook 2026).",
                )
            )

    suggestions.sort(key=lambda s: SEVERITY_ORDER[s.severity])
    skills.sort(key=lambda s: (s.importance != "required", -s.jd_count))

    return AnalysisResult(
        score=score,
        verdict=verdict_for(score),
        areas=areas,
        skills=skills,
        keywords=keywords,
        bullets=bullets,
        sections=sections,
        suggestions=suggestions,
        student=stu,
        stats=Stats(
            resume_words=resume_words,
            jd_words=word_count(jd),
            bullet_count=len(bullets),
            quantified_bullets=quantified,
            strong_verb_bullets=strong,
            required_years=req_years,
            resume_years=years,
            has_email=has_email,
            has_phone=has_phone,
            has_linkedin=has_linkedin,
            has_github=has_github,
        ),
    )
