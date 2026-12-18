"""The scoring engine: plain Python, no network, no AI. Start reading here."""

from .analyze import (
    analyze,
    detect_student,
    estimate_years,
    extract_keywords,
    extract_skills,
    parse_resume,
    past_tense,
    required_years,
    review_bullet,
)
from .models import AnalysisResult
from .reality import RealityCheckResult, detect_role, reality_check
from .skills import SKILLS

__all__ = [
    "SKILLS",
    "AnalysisResult",
    "RealityCheckResult",
    "analyze",
    "detect_role",
    "detect_student",
    "estimate_years",
    "extract_keywords",
    "extract_skills",
    "parse_resume",
    "past_tense",
    "reality_check",
    "required_years",
    "review_bullet",
]
