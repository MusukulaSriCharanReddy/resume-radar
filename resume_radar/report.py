"""A Markdown version of the analysis, for copying or downloading."""

from __future__ import annotations

from .engine.models import AnalysisResult
from .engine.reality import RealityCheckResult
from .engine.text import fmt_num


def to_markdown(r: AnalysisResult, job_title: str | None = None, reality: RealityCheckResult | None = None) -> str:
    lines = [f"# Resume Radar report{f': {job_title}' if job_title else ''}", ""]
    lines += [f"**Match score: {r.score}/100** ({r.verdict})", ""]
    lines += ["| Area | Score | Note |", "| --- | --- | --- |"]
    lines += [f"| {a.label} | {fmt_num(a.score)}/{a.max} | {a.note} |" for a in r.areas]

    matched = [s.name for s in r.skills if s.resume_count > 0]
    missing = [
        f"{s.name} (nice to have)" if s.importance == "preferred" else s.name for s in r.skills if not s.resume_count
    ]
    lines += ["", f"**Matched skills:** {', '.join(matched) or 'none'}"]
    lines += [f"**Missing skills:** {', '.join(missing) or 'none'}", ""]

    lines += ["## Fixes", ""]
    for i, s in enumerate(r.suggestions, 1):
        lines.append(f"{i}. **[{s.severity.upper()}] {s.title}**. {s.detail}")
        lines += [f"   - {e}" for e in s.examples]

    if reality:
        lines += [
            "",
            "## Reality check",
            "",
            f"**Future skills: {reality.readiness}/100.** {reality.headline} {reality.summary}",
            "",
        ]
        if reality.role and reality.role.growth:
            g = reality.role.growth
            lines.append(f"- Field: {reality.role.name}. {g.label} jobs projected +{g.percent}% ({g.period}, BLS).")
        for f in reality.future_skills:
            mark = "✓" if f.shown_by else "○"
            lines.append(f"- {mark} **{f.skill.name}**{'' if f.shown_by else f': {f.skill.first_step}'}")
        lines += ["", "Sources: " + ", ".join(f"[{s.publisher} {s.year}]({s.url})" for s in reality.sources)]

    lines += ["", "_Made with Resume Radar, a free and open source tool._"]
    return "\n".join(lines)
