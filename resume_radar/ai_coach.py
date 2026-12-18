"""Optional AI reality check (the "AI coach").

Off by default. It only runs when the user pastes their own Anthropic API key
and ticks the consent box. The key is used for one request and never stored.

The model is grounded with the same cited data the offline Reality Check uses,
and told to quote only those sources, so its advice stays tied to real numbers.
"""

from __future__ import annotations

import json
import re
from typing import TypedDict

import anthropic

from .data.outlook import FUTURE_SKILLS, ROLE_OUTLOOKS, SOURCES, STUDENT_FACTS
from .engine.models import AnalysisResult
from .engine.reality import RealityCheckResult

AI_MODEL = "claude-opus-5-5"


class GapToday(TypedDict):
    skill: str
    why: str
    fix: str


class FutureSkillAdvice(TypedDict):
    skill: str
    why: str
    source_ids: list[str]
    first_step: str


class PlanPhase(TypedDict):
    weeks: str
    focus: str
    outcome: str


class ProjectIdea(TypedDict):
    title: str
    description: str
    skills: list[str]


class BulletRewrite(TypedDict):
    before: str
    after: str


class AiReality(TypedDict):
    reality: str
    hireable_now: str  # "yes", "stretch" or "not_yet"
    strengths: list[str]
    gaps_today: list[GapToday]
    future_skills: list[FutureSkillAdvice]
    ninety_day_plan: list[PlanPhase]
    project_ideas: list[ProjectIdea]
    bullet_rewrites: list[BulletRewrite]


_STR = {"type": "string"}
_STR_LIST = {"type": "array", "items": _STR}


def _obj(**props: dict) -> dict:
    return {"type": "object", "properties": props, "required": list(props), "additionalProperties": False}


SCHEMA = _obj(
    reality=_STR,
    hireable_now={"type": "string", "enum": ["yes", "stretch", "not_yet"]},
    strengths=_STR_LIST,
    gaps_today={"type": "array", "items": _obj(skill=_STR, why=_STR, fix=_STR)},
    future_skills={
        "type": "array",
        "items": _obj(skill=_STR, why=_STR, source_ids=_STR_LIST, first_step=_STR),
    },
    ninety_day_plan={"type": "array", "items": _obj(weeks=_STR, focus=_STR, outcome=_STR)},
    project_ideas={"type": "array", "items": _obj(title=_STR, description=_STR, skills=_STR_LIST)},
    bullet_rewrites={"type": "array", "items": _obj(before=_STR, after=_STR)},
)


def _grounding_data() -> str:
    data = {
        "sources": [{"id": s.id, "publisher": s.publisher, "title": s.title, "year": s.year} for s in SOURCES],
        "rising_skills": [
            {"name": f.name, "why": f.why, "evidence": [vars(e) for e in f.evidence]} for f in FUTURE_SKILLS
        ],
        "role_outlooks": [
            {
                "name": r.name,
                "growth": vars(r.growth) if r.growth else None,
                "median_pay": vars(r.median_pay) if r.median_pay else None,
                "ai_note": vars(r.ai_note),
                "next_skills": r.next_skills,
            }
            for r in ROLE_OUTLOOKS
        ],
        "student_facts": [vars(e) for e in STUDENT_FACTS],
    }
    return json.dumps(data, indent=1, ensure_ascii=False)


SYSTEM = f"""You are Radar, a candid career coach for students and early-career job seekers.
You give a reality check on a resume for one specific job post: honest about gaps, specific about fixes, and encouraging without flattery.

Look beyond today's match. Jobs are changing quickly as AI spreads, so also tell the student which skills will matter for this kind of role over the next 3 to 5 years and how to start building them.

Ground rules:
- Base market claims only on the cited data below. Put the matching source ids in source_ids. Never invent statistics, salaries or sources. If the data does not cover something, give your view without numbers.
- Never suggest adding a skill or experience the student does not have. Suggest how to gain it.
- Be concrete: name tools, project ideas and first steps a student can start this week for free or cheaply.
- Keep each string short (1 to 2 sentences). Give 2 to 4 items per list, and 3 phases in the 90-day plan.
- bullet_rewrites: rewrite 2 or 3 real bullets from the resume. Keep them truthful; use [brackets] for numbers the student must fill in.
- Write in plain, friendly English. No emojis.

Cited data:
{_grounding_data()}"""


class AiCoachError(Exception):
    """An error with a message a student can act on."""


def redact_contact(text: str) -> str:
    """Remove email addresses and phone numbers before sending."""
    text = re.sub(r"[\w.+-]+@[\w-]+\.[\w.]+", "[email]", text)
    return re.sub(r"\+?\d[\d\s().-]{8,}\d", "[phone]", text)


def run_ai_reality(
    *,
    api_key: str,
    resume: str,
    jd: str,
    analysis: AnalysisResult,
    reality: RealityCheckResult,
    redact: bool = True,
    client: anthropic.Anthropic | None = None,
) -> AiReality:
    """Ask Claude for a personal reality check. Raises AiCoachError with a friendly message on failure."""
    client = client or anthropic.Anthropic(api_key=api_key, max_retries=1)
    summary = {
        "match_score": analysis.score,
        "verdict": analysis.verdict,
        "missing_required_skills": [
            s.name for s in analysis.skills if s.importance == "required" and not s.resume_count
        ],
        "missing_keywords": [k.term for k in analysis.keywords if not k.found],
        "is_student": analysis.student.is_student,
        "detected_role": reality.role.name if reality.role else "unknown",
        "future_skills_not_shown": [f.skill.name for f in reality.future_skills if not f.shown_by],
    }
    user = (
        f"<job_post>\n{jd}\n</job_post>\n\n"
        f"<resume>\n{redact_contact(resume) if redact else resume}\n</resume>\n\n"
        f"<offline_analysis>\n{json.dumps(summary)}\n</offline_analysis>\n\n"
        "Give me my reality check for this job."
    )

    try:
        response = client.beta.messages.create(
            model=AI_MODEL,
            max_tokens=16000,
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
            output_config={"effort": "medium", "format": {"type": "json_schema", "schema": SCHEMA}},
            system=SYSTEM,
            messages=[{"role": "user", "content": user}],
        )
    except anthropic.AuthenticationError as err:
        raise AiCoachError("That API key was not accepted. Check it in the Claude Console and paste it again.") from err
    except anthropic.PermissionDeniedError as err:
        raise AiCoachError(
            "This API key does not have access to the model. Check your Console workspace settings."
        ) from err
    except anthropic.RateLimitError as err:
        raise AiCoachError("Rate limit reached for your key. Wait a minute and try again.") from err
    except anthropic.APIConnectionError as err:
        raise AiCoachError("Could not reach the API. Check your internet connection.") from err
    except anthropic.APIStatusError as err:
        raise AiCoachError(f"The API returned an error ({err.status_code}). {err.message}") from err

    if response.stop_reason == "refusal":
        raise AiCoachError("The model declined this request. Try editing the text and run it again.")
    if response.stop_reason == "max_tokens":
        raise AiCoachError("The answer was cut off. Please try again.")
    text = "".join(block.text for block in response.content if block.type == "text")
    try:
        return json.loads(text)
    except json.JSONDecodeError as err:
        raise AiCoachError("The AI answer could not be read. Please try again.") from err
