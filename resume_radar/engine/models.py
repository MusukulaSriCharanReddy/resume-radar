"""The shapes the analyzer returns. Plain dataclasses, easy to print or turn into JSON."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Literal

Importance = Literal["required", "preferred"]
Severity = Literal["high", "medium", "low"]
ScoreArea = Literal["skills", "keywords", "impact", "structure", "clarity", "experience"]
Verdict = Literal["Strong match", "Good match", "Fair match", "Needs work"]


@dataclass
class SkillHit:
    name: str
    category: str
    importance: Importance
    jd_count: int  # how many times the job description mentions it
    resume_count: int = 0  # how many times the resume mentions it (0 when missing)


@dataclass
class KeywordHit:
    term: str
    jd_count: int
    found: bool


@dataclass
class BulletReview:
    text: str
    quantified: bool
    strong_verb: bool
    too_long: bool
    weak_opener: str | None = None
    rewrite: str | None = None  # a suggested rewrite, only for bullets worth fixing


@dataclass
class Suggestion:
    id: str
    severity: Severity
    area: ScoreArea
    title: str
    detail: str
    examples: list[str] = field(default_factory=list)


@dataclass
class AreaScore:
    area: ScoreArea
    label: str
    score: float  # points earned
    max: int  # points available
    note: str


@dataclass
class StudentSignals:
    is_student: bool
    signals: list[str]  # why we think so, in plain words
    has_internship: bool
    has_project_links: bool
    has_coursework: bool
    has_gpa: bool
    has_activities: bool


@dataclass
class Stats:
    resume_words: int
    jd_words: int
    bullet_count: int
    quantified_bullets: int
    strong_verb_bullets: int
    required_years: int | None
    resume_years: float
    has_email: bool
    has_phone: bool
    has_linkedin: bool
    has_github: bool


@dataclass
class AnalysisResult:
    score: int  # 0 to 100
    verdict: Verdict
    areas: list[AreaScore]
    skills: list[SkillHit]
    keywords: list[KeywordHit]
    bullets: list[BulletReview]
    sections: list[str]
    suggestions: list[Suggestion]
    student: StudentSignals
    stats: Stats

    def area(self, name: ScoreArea) -> AreaScore:
        return next(a for a in self.areas if a.area == name)

    def to_dict(self) -> dict:
        return asdict(self)
