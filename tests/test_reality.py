import pytest

from resume_radar import reality_check
from resume_radar.data.outlook import FUTURE_SKILLS, ROLE_OUTLOOKS, SOURCES
from resume_radar.engine import detect_role


class TestOutlookData:
    def test_every_fact_cites_a_known_source(self):
        ids = {s.id for s in SOURCES}
        future_ids = {f.id for f in FUTURE_SKILLS}
        for skill in FUTURE_SKILLS:
            assert all(e.source in ids for e in skill.evidence), skill.id
        for role in ROLE_OUTLOOKS:
            assert role.ai_note.source in ids
            if role.growth:
                assert role.growth.source in ids
            assert set(role.priorities) <= future_ids

    def test_uses_https_links_everywhere(self):
        assert all(s.url.startswith("https://") for s in SOURCES)
        assert all(link.url.startswith("https://") for f in FUTURE_SKILLS for link in f.learn)


@pytest.mark.parametrize(
    ("title", "role"),
    [
        ("Machine Learning Engineer, New Grad - Quanta", "ml"),
        ("Junior Data Analyst - Northwind", "data"),
        ("Security Analyst Intern", "security"),
        ("Frontend Developer Intern", "software"),
        ("Product Designer", "design"),
        ("Customer Support Specialist", "support"),
    ],
)
def test_detects_the_role_family_from_the_title(title, role):
    assert detect_role(title).id == role


def test_returns_none_for_an_unknown_role():
    assert detect_role("Barista") is None


def test_rewards_resumes_that_show_rising_skills(resume, jobs):
    jd = jobs["frontend-intern"]
    before = reality_check(resume, jd).readiness
    after = reality_check(
        resume + "\n- Built a study helper with the OpenAI API and LLMs; contributed to an open source project", jd
    ).readiness
    assert after > before


def test_lists_the_sources_behind_every_claim(resume, jobs):
    r = reality_check(resume, jobs["ml-engineer"], 40)
    assert r.role.id == "ml"
    assert {"wef-2025", "bls-ooh"} <= {s.id for s in r.sources}
    assert r.quadrant in ("building", "early")
