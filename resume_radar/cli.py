"""Resume Radar from the terminal.

    resume-radar path/to/resume.pdf path/to/job.txt [--json]
    python -m resume_radar path/to/resume.txt path/to/job.txt

Reads plain text, Markdown, PDF and DOCX.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from . import analyze, reality_check
from .engine.text import fmt_num
from .files import UnsupportedFileError, file_to_text


def _read(path: str) -> str:
    try:
        text = file_to_text(path, Path(path).read_bytes())
    except FileNotFoundError:
        sys.exit(f"Could not read {path}: file not found")
    except (OSError, UnsupportedFileError) as err:
        sys.exit(f"Could not read {path}: {err}")
    if not text.strip():
        sys.exit(f"Could not read {path}: the file is empty")
    return text


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="resume-radar",
        description="Score a resume against a job description and get concrete fixes.",
    )
    parser.add_argument("resume", help="your resume (.txt, .md, .pdf or .docx)")
    parser.add_argument("job", help="the job description (.txt or .md)")
    parser.add_argument("--json", action="store_true", help="print machine-readable JSON")
    args = parser.parse_args(argv)

    resume, job = _read(args.resume), _read(args.job)
    r = analyze(resume, job)
    rc = reality_check(resume, job, r.score)

    if args.json:
        print(json.dumps({**r.to_dict(), "reality_check": rc.to_dict()}, indent=2, ensure_ascii=False))
        return 0

    tty = sys.stdout.isatty()

    def paint(code: int):
        return lambda s: f"\x1b[{code}m{s}\x1b[0m" if tty else str(s)

    bold, dim, red, green, yellow, cyan = (paint(c) for c in (1, 2, 31, 32, 33, 36))

    def color_for(score: float):
        return green if score >= 65 else yellow if score >= 45 else red

    def bar(value: float, maximum: float, width: int = 20) -> str:
        filled = int(value / maximum * width + 0.5)
        return ("█" * filled).ljust(width, "░")

    print(f"\n  {bold('RESUME RADAR')}  {color_for(r.score)(bold(f'{r.score}/100'))}  {dim(r.verdict)}\n")
    for a in r.areas:
        score = fmt_num(a.score).rjust(4)
        print(f"  {a.label.ljust(18)} {cyan(bar(a.score, a.max))} {score}/{a.max}  {dim(a.note)}")

    matched = [s.name for s in r.skills if s.resume_count > 0]
    missing = [s.name + ("*" if s.importance == "preferred" else "") for s in r.skills if not s.resume_count]
    print(f"\n  {green('✓ matched')}  {', '.join(matched) or dim('none')}")
    print(f"  {red('✗ missing')}  {', '.join(missing) or dim('none')}  {dim('(* = nice to have)')}\n")

    tags = {"high": red("HIGH"), "medium": yellow("MED "), "low": dim("LOW ")}
    for s in r.suggestions:
        print(f"  {tags[s.severity]}  {bold(s.title)}")
        print(f"        {dim(s.detail)}")
        if s.examples and all(len(e.split(" ")) <= 3 for e in s.examples):
            print(f"        → {', '.join(s.examples)}")
        else:
            for e in s.examples:
                print(f"        → {e}")

    role = rc.role.name if rc.role else "role not recognised"
    print(
        f"\n  {bold('REALITY CHECK')}  future skills {color_for(rc.readiness)(bold(f'{rc.readiness}/100'))}  {dim(role)}"
    )
    print(f"  {rc.headline}")
    if rc.role and rc.role.growth:
        g = rc.role.growth
        print(dim(f"  {g.label}: +{g.percent}% projected jobs {g.period} (BLS)"))
    for f in rc.future_skills:
        mark = green("✓") if f.shown_by else yellow("○")
        print(f"  {mark} {f.skill.name}{dim(' (key for this field)') if f.priority else ''}")
        if not f.shown_by:
            print(dim(f"      start: {f.skill.first_step}"))
    print(dim(f"\n  Sources: {'; '.join(f'{s.title} ({s.year})' for s in rc.sources)}"))
    if r.student.is_student:
        print(dim(f"  Student mode on ({', '.join(r.student.signals)})"))
    print()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
