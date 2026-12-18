"""Reality Check: looks past "does my resume match this post today?" and asks
"am I building the skills this kind of job will need over the next few years?"

Fully offline and deterministic. All market data comes from cited sources in
resume_radar/data/outlook.py.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Literal

from ..data.outlook import FUTURE_SKILLS, ROLE_OUTLOOKS, SOURCES, FutureSkill, RoleOutlook, Source
from .skills import SKILLS_BY_NAME
from .text import clean_text, count_term

Quadrant = Literal["future-ready", "strong-today", "building", "early"]

DEFAULT_PRIORITIES = ["ai-literacy", "data-literacy", "verify-ai", "collaboration"]

HEADLINES: dict[str, str] = {
    "future-ready": "Ready now, and building the right skills for what’s next.",
    "strong-today": "A good fit today, but thin on the skills this field is moving toward.",
    "building": "Some gaps for this post today, but you already show skills that are rising.",
    "early": "Early days: there are gaps for this post and for where the field is heading. "
    "The steps below show where to start.",
}


@dataclass
class FutureSkillCheck:
    skill: FutureSkill
    shown_by: list[str]  # terms from the resume that show this skill; empty when not shown
    priority: bool  # True when this skill is a top priority for the detected role


@dataclass
class NextSkillCheck:
    name: str
    have: bool


@dataclass
class RealityCheckResult:
    role: RoleOutlook | None
    future_skills: list[FutureSkillCheck]
    next_skills: list[NextSkillCheck]
    readiness: int  # 0 to 100: share of rising skills shown, priority skills weighted double
    quadrant: Quadrant
    headline: str
    summary: str
    sources: list[Source]

    def to_dict(self) -> dict:
        return asdict(self)


def detect_role(jd: str) -> RoleOutlook | None:
    """Pick the role family that best fits the job post. Title words count triple."""
    text = clean_text(jd)
    title = next((line for line in text.split("\n") if line.strip()), "")
    best: tuple[RoleOutlook, int] | None = None
    for role in ROLE_OUTLOOKS:
        score = 0
        for phrase in role.match:
            score += count_term(title, phrase) * 3
            score += min(2, count_term(text, phrase))
        # Earlier, more specific families win ties (ML before data before software).
        if score > 0 and (best is None or score > best[1]):
            best = (role, score)
    return best[0] if best else None


def _has_skill(resume: str, name: str) -> bool:
    skill = SKILLS_BY_NAME.get(name)
    terms = skill.variants() if skill else [(name, False)]
    return any(count_term(resume, term, cs) > 0 for term, cs in terms)


def _join(items: list[str]) -> str:
    if len(items) <= 1:
        return "".join(items)
    return f"{', '.join(items[:-1])} and {items[-1]}"


def reality_check(resume_text: str, jd_text: str, match_score: int | None = None) -> RealityCheckResult:
    """Compare a resume with the skills research says are rising for this kind of job."""
    resume = clean_text(resume_text)
    role = detect_role(jd_text)
    priorities = set(role.priorities if role else DEFAULT_PRIORITIES)

    future_skills = [
        FutureSkillCheck(
            skill=skill,
            shown_by=[t for t in skill.detect if count_term(resume, t) > 0][:4],
            priority=skill.id in priorities,
        )
        for skill in FUTURE_SKILLS
    ]
    future_skills.sort(key=lambda f: not f.priority)

    got = total = 0
    for f in future_skills:
        weight = 2 if f.priority else 1
        total += weight
        if f.shown_by:
            got += weight
    readiness = int(got / total * 100 + 0.5) if total else 0

    next_skills = [NextSkillCheck(name, _has_skill(resume, name)) for name in (role.next_skills if role else [])]

    today = 50 if match_score is None else match_score
    quadrant: Quadrant
    if today >= 65 and readiness >= 60:
        quadrant = "future-ready"
    elif today >= 65:
        quadrant = "strong-today"
    elif readiness >= 60:
        quadrant = "building"
    else:
        quadrant = "early"

    missing = [f.skill.name[:1].lower() + f.skill.name[1:] for f in future_skills if f.priority and not f.shown_by]
    role_name = role.name.lower() if role else "this kind of role"
    if not missing:
        summary = (
            f"Your resume already shows every skill we track as a priority for {role_name}. "
            "Keep adding proof: numbers, links and shipped work."
        )
    else:
        one = len(missing) == 1
        summary = (
            f"For {role_name}, the sources we track point to {_join(missing)} as "
            f"{'a skill that matters' if one else 'skills that matter'} more each year. "
            f"Your resume doesn’t show {'it' if one else 'them'} yet."
        )

    used: set[str] = set()
    if role:
        if role.growth:
            used.add(role.growth.source)
        used.add(role.ai_note.source)
    for f in future_skills:
        used.update(e.source for e in f.skill.evidence)

    return RealityCheckResult(
        role=role,
        future_skills=future_skills,
        next_skills=next_skills,
        readiness=readiness,
        quadrant=quadrant,
        headline=HEADLINES[quadrant],
        summary=summary,
        sources=[s for s in SOURCES if s.id in used],
    )
