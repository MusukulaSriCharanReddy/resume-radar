import pytest

from resume_radar import analyze
from resume_radar.engine import (
    estimate_years,
    extract_keywords,
    extract_skills,
    parse_resume,
    past_tense,
    required_years,
    review_bullet,
)


def skill_names(text: str) -> list[str]:
    return [s.name for s in extract_skills(text)]


class TestExtractSkills:
    def test_separates_required_and_preferred_skills(self):
        skills = {
            s.name: s.importance for s in extract_skills("Requirements\n- Python and SQL\n\nNice to have\n- Tableau")
        }
        assert skills["Python"] == "required"
        assert skills["Tableau"] == "preferred"

    def test_marks_inline_a_plus_mentions_as_preferred(self):
        [docker] = extract_skills("Docker experience is a plus")
        assert (docker.name, docker.importance) == ("Docker", "preferred")

    def test_does_not_treat_the_verbs_go_or_excel_as_skills(self):
        names = skill_names("You will go above and beyond and excel at teamwork")
        assert "Go" not in names
        assert "Excel" not in names

    def test_resolves_aliases_to_one_skill(self):
        names = skill_names("Experience with ReactJS, k8s and Postgres")
        assert {"React", "Kubernetes", "PostgreSQL"} <= set(names)

    def test_knows_dotnet_without_matching_aspnet_twice(self):
        assert ".NET" in skill_names("We use .NET and C# daily")
        assert ".NET" in skill_names("Build APIs in ASP.NET Core")


def test_keywords_skip_the_company_name_and_generic_words(jobs):
    jd = jobs["data-analyst"]
    terms = [k.term for k in extract_keywords(jd, extract_skills(jd))]
    assert "northwind" not in terms
    assert "experience" not in terms
    assert "analyst" in terms


@pytest.mark.parametrize(
    ("text", "years"),
    [
        ("3+ years of experience with React", 3),
        ("2-4 years of professional experience", 2),
        ("Senior Engineer\nRequired: C++, 5+ years", 5),
        ("Great culture and snacks", None),
    ],
)
def test_required_years(text, years):
    assert required_years(text) == years


class TestResumeParsing:
    def test_finds_standard_section_headings(self, resume):
        _, sections = parse_resume(resume)
        assert sections == ["education", "experience", "projects", "skills"]

    def test_glues_wrapped_pdf_lines_back_onto_their_bullet(self):
        lines, _ = parse_resume("Experience\n- Built a thing that\nsaved 10 hours a week")
        assert lines[0].text == "Built a thing that saved 10 hours a week"

    def test_estimates_years_from_dates_but_ignores_education(self, today):
        lines, _ = parse_resume("Education\nBS 2018 - 2022\nExperience\nEngineer, Jan 2023 - Jan 2025")
        assert estimate_years(lines, today) == 2


class TestBulletReview:
    def test_flags_weak_openers_and_suggests_a_rewrite(self):
        r = review_bullet("Responsible for updating the website")
        assert r.weak_opener == "Responsible for"
        assert r.rewrite.startswith("Updated the website")

    def test_recognises_quantified_strong_bullets(self):
        r = review_bullet("Reduced load time by 35% with code splitting")
        assert r.quantified and r.strong_verb
        assert r.rewrite is None

    @pytest.mark.parametrize(
        ("gerund", "past"),
        [("updating", "Updated"), ("planning", "Planned"), ("studying", "Studied"), ("writing", "Wrote")],
    )
    def test_turns_gerunds_into_past_tense(self, gerund, past):
        assert past_tense(gerund) == past


class TestAnalyze:
    def test_score_is_0_to_100_and_areas_add_up(self, resume, jobs, today):
        for jd in jobs.values():
            r = analyze(resume, jd, today=today)
            assert 0 <= r.score <= 100
            assert abs(sum(a.score for a in r.areas) - r.score) <= 1
            assert sum(a.max for a in r.areas) == 100

    def test_sample_scores_stay_stable(self, resume, jobs, today):
        # If you change the scoring on purpose, update these numbers and say why in your PR.
        assert analyze(resume, jobs["frontend-intern"], today=today).score == 57

    def test_ranks_the_sample_student_higher_for_frontend_than_backend(self, resume, jobs, today):
        frontend = analyze(resume, jobs["frontend-intern"], today=today).score
        backend = analyze(resume, jobs["backend-engineer"], today=today).score
        assert frontend > backend

    def test_scores_a_tailored_resume_higher(self, resume, jobs, today):
        jd = jobs["data-analyst"]
        before = analyze(resume, jd, today=today).score
        tailored = resume.replace(
            "Skills",
            "Analytics\n- Built Tableau and Power BI dashboards on SQL sales data for 3 store managers\n"
            "- Ran A/B testing on promotions with Pandas and statistics, lifting conversions 8%\n\nSkills",
        )
        assert analyze(tailored, jd, today=today).score > before

    def test_puts_high_severity_suggestions_first(self, jobs, today):
        severities = [s.severity for s in analyze("just some text", jobs["frontend-intern"], today=today).suggestions]
        assert severities[0] == "high"
        assert severities.index("low") > len(severities) - 1 - severities[::-1].index("high")

    def test_handles_empty_input(self):
        analyze("", "")

    def test_gives_no_free_points_when_the_job_post_has_nothing_to_match(self):
        r = analyze("Jane Doe\nPython developer", "Hello there, thanks for reading this note today.")
        assert r.area("skills").score == 0
        assert r.area("keywords").score == 0
        assert r.score < 40

    def test_result_converts_to_json_ready_dict(self, resume, jobs, today):
        data = analyze(resume, jobs["frontend-intern"], today=today).to_dict()
        assert data["score"] == 57
        assert data["skills"][0]["importance"] == "required"
