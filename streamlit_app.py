"""Resume Radar web app.

Run it with:

    streamlit run streamlit_app.py

All the scoring lives in the resume_radar package. This file only lays out the page.
"""

from __future__ import annotations

import streamlit as st

from resume_radar import analyze, reality_check
from resume_radar.data.outlook import STUDENT_FACTS, source_by_id
from resume_radar.data.samples import SAMPLE_JOBS, SAMPLE_RESUME
from resume_radar.files import UnsupportedFileError, file_to_text
from resume_radar.report import to_markdown
from resume_radar.web.components import (
    CSS,
    area_bars,
    chips,
    esc,
    radar_chart,
    score_ring,
    stat,
    suggestion_card,
    ticker,
)

REPO = "https://github.com/MusukulaSriCharanReddy/resume-radar"
JOBS = {job.id: job for job in SAMPLE_JOBS}
QUADRANT_LABEL = {
    "future-ready": "Future ready",
    "strong-today": "Strong today",
    "building": "Building",
    "early": "Early days",
}

st.set_page_config(page_title="Resume Radar", page_icon="📡", layout="wide")
st.html(f"<style>{CSS}</style>")

# ---------------------------------------------------------------------------
# State and callbacks
# ---------------------------------------------------------------------------

st.session_state.setdefault("resume", "")
st.session_state.setdefault("job", "")
st.session_state.setdefault("job_title", None)


def load_sample_resume() -> None:
    st.session_state.resume = SAMPLE_RESUME


def load_sample_job() -> None:
    job = JOBS.get(st.session_state.get("sample_job"))
    if job:
        st.session_state.job = job.text
        st.session_state.job_title = f"{job.title} at {job.company}"


def clear_all() -> None:
    st.session_state.resume = ""
    st.session_state.job = ""
    st.session_state.job_title = None
    st.session_state.pop("results", None)


# ---------------------------------------------------------------------------
# Hero
# ---------------------------------------------------------------------------

st.html(
    """
<section class="rr-hero">
  <div class="rr-kicker">📡 Resume Radar · open source · built for students</div>
  <h1>See your resume <em>the way the job post does.</em></h1>
  <p>Paste a job description, add your resume, and get a match score, the skills you are missing,
  a ranked list of fixes, and a reality check on the skills that will matter over the next few years.</p>
  <div class="rr-pills"><span>No sign-up</span><span>Nothing stored</span><span>110+ skills</span>
  <span>Cited research</span><span>MIT licensed</span></div>
</section>"""
)
st.html(
    ticker(
        [
            "Resume Radar",
            "Required vs nice to have",
            "110+ skills and aliases",
            "Bullet rewrites",
            "Future skills reality check",
            "Works with PDF + DOCX",
            "Written in Python",
            "Built for students",
        ]
    )
)

# ---------------------------------------------------------------------------
# Inputs
# ---------------------------------------------------------------------------

left, right = st.columns(2, gap="large")

with left:
    st.html('<div class="rr-step">Step 1</div>')
    st.subheader("Your resume")
    upload = st.file_uploader(
        "Upload a PDF, DOCX or text file",
        type=["pdf", "docx", "txt", "md"],
        help="The file is read in memory to pull out the text. It is never saved.",
    )
    if upload is not None and st.session_state.get("last_upload") != upload.file_id:
        try:
            st.session_state.resume = file_to_text(upload.name, upload.getvalue())
            st.session_state.last_upload = upload.file_id
        except UnsupportedFileError as err:
            st.error(str(err))
        except Exception:
            st.error("We could not read that file. Try another format, or paste the text below.")
    st.text_area("Or paste the text", key="resume", height=300, placeholder="Paste your resume here…")
    st.button("Use the sample resume", on_click=load_sample_resume, icon=":material/description:")

with right:
    st.html('<div class="rr-step">Step 2</div>')
    st.subheader("The job post")
    st.pills(
        "Try a sample job",
        options=list(JOBS),
        format_func=lambda job_id: JOBS[job_id].title,
        key="sample_job",
        on_change=load_sample_job,
    )
    st.text_area("Paste the full job description", key="job", height=300, placeholder="Paste the job post here…")
    student_choice = st.segmented_control(
        "Student mode",
        ["Auto", "I'm a student", "Not a student"],
        default="Auto",
        help="Auto looks for signs like an expected graduation date. Students get credit for projects and internships.",
    )

run_col, clear_col, _ = st.columns([1.2, 1, 4])
run = run_col.button("Run the scan", type="primary", icon=":material/radar:", width="stretch")
clear_col.button("Clear", on_click=clear_all, width="stretch")

if run:
    resume, job = st.session_state.resume, st.session_state.job
    if len(resume.split()) < 20 or len(job.split()) < 15:
        st.warning("Add a bit more text: the full resume and the full job post give the most honest score.")
    else:
        student = {"Auto": None, "I'm a student": True, "Not a student": False}.get(student_choice or "Auto")
        result = analyze(resume, job, student=student)
        st.session_state.results = {
            "analysis": result,
            "reality": reality_check(resume, job, result.score),
            "resume": resume,
            "job": job,
            "title": st.session_state.job_title,
        }

# ---------------------------------------------------------------------------
# Results
# ---------------------------------------------------------------------------

results = st.session_state.get("results")
if results:
    r = results["analysis"]
    rc = results["reality"]
    st.divider()
    st.html('<div class="rr-step">Step 3 · your results</div>')

    c1, c2, c3 = st.columns([1, 1.25, 1.4], gap="large")
    with c1:
        st.html(score_ring(r.score, "Match score", r.verdict))
        st.html(score_ring(rc.readiness, "Future skills", QUADRANT_LABEL[rc.quadrant], size=132))
    with c2:
        st.html(radar_chart(r.areas))
    with c3:
        st.html(area_bars(r.areas))

    if r.student.is_student:
        st.info(
            f"Student mode is on ({', '.join(r.student.signals) or 'you turned it on'}). "
            "Projects and internships count toward experience.",
            icon=":material/school:",
        )

    fixes, skills_tab, bullets_tab, reality_tab, coach_tab, report_tab = st.tabs(
        [
            f"Fixes ({len(r.suggestions)})",
            "Skills and keywords",
            "Bullets",
            "Reality check",
            "AI coach",
            "Report",
        ]
    )

    with fixes:
        st.caption("Ranked by how much each one matters. Start at the top, then rescan.")
        for i, s in enumerate(r.suggestions, 1):
            st.html(suggestion_card(s, i))

    with skills_tab:
        matched = [s.name for s in r.skills if s.resume_count > 0]
        missing_req = [s.name for s in r.skills if not s.resume_count and s.importance == "required"]
        missing_pref = [s.name for s in r.skills if not s.resume_count and s.importance == "preferred"]
        st.markdown("**Skills you show**")
        st.html(chips(matched, "good"))
        st.markdown("**Required skills not found**")
        st.html(chips(missing_req, "bad"))
        st.markdown("**Nice to have, not found**")
        st.html(chips(missing_pref, "soft"))
        st.markdown("**Key terms from the job post**")
        st.html(
            chips([k.term for k in r.keywords if k.found], "good")
            + chips([k.term for k in r.keywords if not k.found], "bad")
        )
        st.caption("Green: in your resume. Red: missing. Only add what honestly describes your work.")

    with bullets_tab:
        if not r.bullets:
            st.write("No bullet points found. Write your experience as short bullets that start with a verb.")
        for b in r.bullets:
            flags = [
                "✓ number" if b.quantified else "○ no number",
                "✓ strong verb" if b.strong_verb else "○ weak start",
            ]
            if b.too_long:
                flags.append("○ too long")
            rewrite = f'<div class="rr-rewrite">→ {esc(b.rewrite)}</div>' if b.rewrite else ""
            st.html(
                f'<div class="rr-bullet">{esc(b.text)}<div class="rr-flags">{" · ".join(flags)}</div>{rewrite}</div>'
            )

    with reality_tab:
        st.subheader(rc.headline)
        st.write(rc.summary)
        role = rc.role
        cols = st.columns(3)
        cols[0].html(stat("Field", role.name if role else "Not recognised", "from the job title and text"))
        if role and role.growth:
            cols[1].html(
                stat(
                    "Projected job growth",
                    f"+{role.growth.percent}%",
                    f"{role.growth.label}, {role.growth.period} (BLS)",
                )
            )
        if role and role.median_pay:
            cols[2].html(stat("Median pay", f"${role.median_pay.usd:,}", f"{role.median_pay.year} (BLS)"))
        if role:
            src = source_by_id(role.ai_note.source)
            st.caption(f"How AI changes this field: {role.ai_note.fact} ({src.publisher if src else ''})")

        st.markdown("#### Skills that are rising")
        for f in rc.future_skills:
            icon = "✅" if f.shown_by else "⭕"
            key = " · key for this field" if f.priority else ""
            with st.expander(f"{icon} {f.skill.name}{key}"):
                st.write(f.skill.why)
                if f.shown_by:
                    st.markdown("Your resume shows it through: " + ", ".join(f"`{t}`" for t in f.shown_by))
                else:
                    st.markdown(f"**First step:** {f.skill.first_step}")
                for e in f.skill.evidence:
                    src = source_by_id(e.source)
                    if src:
                        st.markdown(f"- {e.fact} [{src.publisher} {src.year}]({src.url})")
                if f.skill.learn:
                    st.markdown("Learn: " + " · ".join(f"[{link.label}]({link.url})" for link in f.skill.learn))

        if rc.next_skills:
            st.markdown("#### Concrete skills to add next")
            st.html(
                chips([n.name for n in rc.next_skills if n.have], "good")
                + chips([n.name for n in rc.next_skills if not n.have], "soft")
            )

        if r.student.is_student:
            st.markdown("#### For students")
            for fact in STUDENT_FACTS:
                src = source_by_id(fact.source)
                st.markdown(f"- {fact.fact} ({src.publisher} {src.year})" if src else f"- {fact.fact}")

        st.caption("Sources: " + " · ".join(f"[{s.title}]({s.url})" for s in rc.sources))

    with coach_tab:
        st.markdown(
            "Want a deeper, personal read? The AI coach sends your resume and the job post to Anthropic's Claude API "
            "using **your own API key**, and returns an honest verdict, a 90-day plan, project ideas and bullet "
            "rewrites, grounded in the same cited data. It is off until you turn it on."
        )
        api_key = st.text_input(
            "Anthropic API key", type="password", help="Used for this one request and never stored."
        )
        redact = st.checkbox("Remove my email and phone number before sending", value=True)
        consent = st.checkbox("I agree to send my resume and this job post to the Anthropic API with my key")
        if st.button("Get my AI reality check", disabled=not (api_key and consent), icon=":material/auto_awesome:"):
            from resume_radar.ai_coach import AiCoachError, run_ai_reality

            with st.spinner("Reading your resume…"):
                try:
                    st.session_state.ai = run_ai_reality(
                        api_key=api_key,
                        resume=results["resume"],
                        jd=results["job"],
                        analysis=r,
                        reality=rc,
                        redact=redact,
                    )
                except AiCoachError as err:
                    st.error(str(err))
        ai = st.session_state.get("ai")
        if ai:
            verdict = {"yes": "Ready to apply", "stretch": "A stretch, but worth applying", "not_yet": "Not yet"}
            st.subheader(verdict.get(ai["hireable_now"], ai["hireable_now"]))
            st.write(ai["reality"])
            if ai["strengths"]:
                st.markdown("**Strengths:** " + ", ".join(ai["strengths"]))
            for g in ai["gaps_today"]:
                st.markdown(f"- **{g['skill']}**: {g['why']} *Fix:* {g['fix']}")
            st.markdown("#### 90-day plan")
            for p in ai["ninety_day_plan"]:
                st.markdown(f"- **{p['weeks']}**: {p['focus']} → {p['outcome']}")
            st.markdown("#### Project ideas")
            for p in ai["project_ideas"]:
                st.markdown(f"- **{p['title']}**: {p['description']} ({', '.join(p['skills'])})")
            st.markdown("#### Bullet rewrites")
            for b in ai["bullet_rewrites"]:
                st.markdown(f"- ~~{b['before']}~~  \n  {b['after']}")

    with report_tab:
        report = to_markdown(r, results["title"], rc)
        st.download_button(
            "Download report (.md)", report, file_name="resume-radar-report.md", icon=":material/download:"
        )
        st.code(report, language="markdown")

st.html(
    f"""
<div class="rr-footer">
  Resume Radar is free and open source, written in Python. Your text is read in memory to score it and is never saved.
  When you run it on your own computer, nothing leaves it unless you turn on the AI coach.
  <a href="{REPO}">Code on GitHub</a> · <a href="{REPO}/blob/main/CONTRIBUTING.md">Contribute</a>
  · <a href="{REPO}/blob/main/docs/SOURCES.md">Data sources</a>
</div>"""
)
