"""Small HTML and SVG pieces for the Streamlit app.

Each function returns a string of HTML. Anything that can come from a user
(resume or job text) is escaped with ``esc`` before it goes into the page.
"""

from __future__ import annotations

import base64
import math
from html import escape
from pathlib import Path

from ..engine.models import AreaScore, Suggestion
from ..engine.text import fmt_num

LIME = "#d7ff3e"
MINT = "#5ef0b1"
AMBER = "#ffb547"
CORAL = "#ff6b6b"
MUTED = "#8a94a0"
GRID = "#262c33"

CSS = (Path(__file__).parent / "style.css").read_text(encoding="utf-8")


def esc(text: object) -> str:
    return escape(str(text), quote=True)


SVG_FONT = "font-family: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace"


def svg_img(svg: str, label: str, width: str) -> str:
    """Embed an SVG as an image. Streamlit strips inline <svg> tags, but images are fine."""
    data = base64.b64encode(svg.encode("utf-8")).decode("ascii")
    return f'<img src="data:image/svg+xml;base64,{data}" alt="{esc(label)}" style="width:{width};max-width:100%"/>'


def color_for(score: float) -> str:
    """Lime for strong, mint for good, amber for fair, coral for needs work."""
    if score >= 80:
        return LIME
    if score >= 65:
        return MINT
    if score >= 45:
        return AMBER
    return CORAL


def ticker(items: list[str]) -> str:
    """A scrolling strip of short phrases, like a station display board."""
    cells = "".join(f"<span>{esc(i)}</span><b>●</b>" for i in items)
    return f'<div class="rr-ticker" aria-hidden="true"><div class="rr-ticker-track">{cells}{cells}</div></div>'


def score_ring(score: int, label: str, caption: str = "", size: int = 168) -> str:
    """A circular gauge with the score in the middle."""
    r = size / 2 - 12
    circumference = 2 * math.pi * r
    filled = circumference * max(0, min(100, score)) / 100
    color = color_for(score)
    c = size / 2
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">
  <style>
    .arc {{ animation: draw 1.1s ease-out both; }}
    @keyframes draw {{ from {{ stroke-dasharray: 0 {circumference:.1f}; }} }}
    @media (prefers-reduced-motion: reduce) {{ .arc {{ animation: none; }} }}
    text {{ {SVG_FONT}; }}
  </style>
  <circle cx="{c}" cy="{c}" r="{r}" fill="none" stroke="{GRID}" stroke-width="10"/>
  <circle class="arc" cx="{c}" cy="{c}" r="{r}" fill="none" stroke="{color}" stroke-width="10" stroke-linecap="round"
    stroke-dasharray="{filled:.1f} {circumference:.1f}" transform="rotate(-90 {c} {c})"/>
  <text x="50%" y="52%" text-anchor="middle" font-size="{size * 0.27:.0f}" font-weight="600" fill="{color}">{score}</text>
  <text x="50%" y="66%" text-anchor="middle" font-size="12" fill="{MUTED}">/ 100</text>
</svg>"""
    return f"""<div class="rr-ring">
  {svg_img(svg, f"{label}: {score} out of 100", f"{size}px")}
  <div class="rr-ring-label">{esc(label)}</div>
  <div class="rr-ring-caption" style="color:{color}">{esc(caption)}</div>
</div>"""


def radar_chart(areas: list[AreaScore], size: int = 340) -> str:
    """A six-point radar chart: each spoke is one scoring area, as a share of its maximum."""
    c = size / 2
    r = size / 2 - 78
    n = len(areas)

    def point(i: int, frac: float) -> tuple[float, float]:
        angle = -math.pi / 2 + 2 * math.pi * i / n
        return c + r * frac * math.cos(angle), c + r * frac * math.sin(angle)

    rings = []
    for level in (0.25, 0.5, 0.75, 1):
        pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in (point(i, level) for i in range(n)))
        rings.append(f'<polygon points="{pts}" fill="none" stroke="{GRID}" stroke-width="1"/>')
    spokes = "".join(
        f'<line x1="{c}" y1="{c}" x2="{x:.1f}" y2="{y:.1f}" stroke="{GRID}"/>'
        for x, y in (point(i, 1) for i in range(n))
    )
    shape = " ".join(f"{x:.1f},{y:.1f}" for x, y in (point(i, a.score / a.max) for i, a in enumerate(areas)))
    dots = "".join(
        f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.5" fill="{LIME}"/>'
        for x, y in (point(i, a.score / a.max) for i, a in enumerate(areas))
    )
    labels = []
    for i, a in enumerate(areas):
        x, y = point(i, 1.22)
        anchor = "middle" if abs(x - c) < 10 else ("start" if x > c else "end")
        labels.append(
            f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-size="11" fill="#c3cad2">'
            f"{esc(a.label.split()[0])}"
            f'<tspan x="{x:.1f}" dy="14" font-size="10" fill="{MUTED}">{fmt_num(a.score)}/{a.max}</tspan></text>'
        )
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">
  <style>
    text {{ {SVG_FONT}; }}
    .shape {{ transform-origin: {c}px {c}px; animation: grow 0.9s ease-out both; }}
    @keyframes grow {{ from {{ transform: scale(0); opacity: 0; }} }}
    @media (prefers-reduced-motion: reduce) {{ .shape {{ animation: none; }} }}
  </style>
  {"".join(rings)}{spokes}
  <g class="shape">
    <polygon points="{shape}" fill="{LIME}" fill-opacity="0.18" stroke="{LIME}" stroke-width="2"/>
    {dots}
  </g>
  {"".join(labels)}
</svg>"""
    summary = ", ".join(f"{a.label} {fmt_num(a.score)} of {a.max}" for a in areas)
    return f'<div class="rr-radar">{svg_img(svg, "Score by area: " + summary, "100%")}</div>'


def area_bars(areas: list[AreaScore]) -> str:
    rows = []
    for a in areas:
        pct = 100 * a.score / a.max
        rows.append(
            f"""<div class="rr-bar">
  <div class="rr-bar-head"><span>{esc(a.label)}</span><code>{fmt_num(a.score)}/{a.max}</code></div>
  <div class="rr-bar-track"><div class="rr-bar-fill" style="width:{pct:.0f}%;background:{color_for(pct)}"></div></div>
  <div class="rr-bar-note">{esc(a.note)}</div>
</div>"""
        )
    return "".join(rows)


def chips(items: list[str], kind: str = "neutral") -> str:
    if not items:
        return '<span class="rr-muted">none</span>'
    return "".join(f'<span class="rr-chip rr-chip-{kind}">{esc(i)}</span>' for i in items)


SEVERITY_LABEL = {"high": "High", "medium": "Medium", "low": "Low"}


def suggestion_card(s: Suggestion, index: int) -> str:
    examples = ""
    if s.examples:
        short = all(len(e.split()) <= 3 for e in s.examples)
        if short:
            examples = f'<div class="rr-card-chips">{chips(s.examples)}</div>'
        else:
            examples = "<ul>" + "".join(f"<li>{esc(e)}</li>" for e in s.examples) + "</ul>"
    return f"""
<div class="rr-card rr-card-{s.severity}">
  <div class="rr-card-top"><span class="rr-num">{index:02d}</span>
    <span class="rr-sev rr-sev-{s.severity}">{SEVERITY_LABEL[s.severity]}</span>
    <span class="rr-area">{esc(s.area)}</span></div>
  <h4>{esc(s.title)}</h4>
  <p>{esc(s.detail)}</p>
  {examples}
</div>"""


def stat(label: str, value: str, note: str = "") -> str:
    return (
        f'<div class="rr-stat"><div class="rr-stat-label">{esc(label)}</div>'
        f'<div class="rr-stat-value">{esc(value)}</div><div class="rr-stat-note">{esc(note)}</div></div>'
    )
