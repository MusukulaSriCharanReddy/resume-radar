"""Word lists the analyzer uses to judge writing quality. Contributions welcome."""

from __future__ import annotations

import re
from dataclasses import dataclass

# Strong verbs that make a bullet point sound like an achievement.
ACTION_VERBS = frozenset(
    """accelerated achieved acquired adapted administered advised analyzed analysed architected arranged assembled assessed automated
    boosted built calculated captured championed coached collaborated compiled completed composed computed conceived conducted
    configured consolidated constructed consulted contributed converted coordinated created cut debugged decreased defined delivered
    deployed designed developed devised diagnosed directed discovered doubled drove earned eliminated enabled engineered enhanced
    established evaluated executed expanded expedited experimented facilitated forecasted formulated founded generated grew guided
    halved headed identified implemented improved increased influenced initiated innovated inspected installed instituted integrated
    interviewed introduced invented investigated launched led leveraged lowered maintained managed mapped maximized measured mentored
    migrated minimized modeled modelled modernized monitored motivated negotiated optimized orchestrated organized organised overhauled
    owned partnered persuaded piloted pioneered planned presented prioritized processed produced programmed promoted proposed
    prototyped published quantified raised ran rebuilt redesigned reduced refactored refined reorganized replaced researched resolved
    restructured revamped saved scaled scheduled secured shipped simplified solved spearheaded standardized streamlined strengthened
    structured supervised surveyed synthesized taught tested trained transformed translated tripled troubleshot tuned unified upgraded
    validated visualized won wrote graded tutored hosted authored crafted curated drafted edited onboarded audited
    benchmarked containerized documented localized mentored modeled ported prepared recruited reviewed sourced""".split()
)


@dataclass(frozen=True)
class WeakOpener:
    """An opener that hides what you actually did, and stronger verbs to try instead."""

    pattern: re.Pattern[str]
    label: str
    try_instead: tuple[str, ...]


def _weak(pattern: str, label: str, *try_instead: str) -> WeakOpener:
    return WeakOpener(re.compile(pattern, re.IGNORECASE), label, try_instead)


WEAK_OPENERS: list[WeakOpener] = [
    _weak(r"^(was |am |been )?responsible for\b", "Responsible for", "Led", "Owned", "Managed"),
    _weak(r"^(i )?worked on\b", "Worked on", "Built", "Developed", "Shipped"),
    _weak(r"^(i )?worked with\b", "Worked with", "Collaborated with", "Partnered with"),
    _weak(r"^(i )?helped( to)?\b", "Helped", "Supported", "Enabled", "Contributed to"),
    _weak(r"^(i )?assisted( with| in)?\b", "Assisted", "Supported", "Co-led", "Contributed to"),
    _weak(r"^(i )?participated in\b", "Participated in", "Contributed to", "Drove", "Delivered"),
    _weak(r"^(i )?was involved in\b", "Was involved in", "Drove", "Delivered", "Contributed to"),
    _weak(r"^duties included\b", "Duties included", "Managed", "Handled", "Ran"),
    _weak(r"^tasked with\b", "Tasked with", "Delivered", "Executed", "Completed"),
    _weak(r"^(i )?did\b", "Did", "Executed", "Completed", "Performed"),
    _weak(r"^(i )?made\b", "Made", "Created", "Designed", "Built"),
    _weak(r"^(i )?used\b", "Used", "Applied", "Leveraged", "Implemented"),
    _weak(r"^(i )?handled\b", "Handled", "Managed", "Resolved", "Ran"),
]

# Overused words recruiters skim past.
BUZZWORDS = [
    "hardworking",
    "hard-working",
    "hard worker",
    "team player",
    "go-getter",
    "self-starter",
    "self starter",
    "detail-oriented",
    "detail oriented",
    "results-driven",
    "results driven",
    "synergy",
    "think outside the box",
    "dynamic",
    "passionate",
    "motivated individual",
    "best of breed",
    "go-to person",
    "proactive",
    "rockstar",
    "ninja",
    "guru",
]

# Resume section headings. The order matters: the first match wins.
SECTION_HEADERS: dict[str, re.Pattern[str]] = {
    name: re.compile(pattern, re.IGNORECASE)
    for name, pattern in {
        "summary": r"^(professional\s+)?(summary|profile|objective|about( me)?|career objective)\b",
        "experience": r"^(work\s+|professional\s+|relevant\s+)?(experience|employment( history)?|work history|internships?)\b",
        "education": r"^(education|academic (background|qualifications)|academics)\b",
        "skills": r"^((technical|core|key)\s+)?(skills|technologies|tech stack|tools( (and|&) technologies)?|competencies)\b",
        "projects": r"^((academic|personal|selected|key)\s+)?projects\b",
        "certifications": r"^(certifications?|licenses?|courses|coursework)\b",
        "achievements": r"^(achievements|awards|honors|honours|accomplishments)\b",
        "leadership": r"^(leadership|activities|extracurricular|volunteer(ing)?|positions of responsibility)\b",
    }.items()
}
