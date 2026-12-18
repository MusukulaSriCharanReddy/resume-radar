"""Resume Radar: score a resume against a job description and get concrete fixes.

>>> from resume_radar import analyze, reality_check
>>> result = analyze(resume_text, job_text)
>>> result.score, result.verdict
"""

from .engine import AnalysisResult, RealityCheckResult, analyze, reality_check

__version__ = "2.0.0"
__all__ = ["AnalysisResult", "RealityCheckResult", "__version__", "analyze", "reality_check"]
