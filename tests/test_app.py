"""Run the Streamlit app headless and click through a scan."""

from pathlib import Path

import pytest

pytest.importorskip("streamlit")
from streamlit.testing.v1 import AppTest  # noqa: E402

from resume_radar.data.samples import SAMPLE_JOBS, SAMPLE_RESUME  # noqa: E402

APP = str(Path(__file__).resolve().parents[1] / "streamlit_app.py")


def test_app_loads_and_scores_a_resume():
    at = AppTest.from_file(APP).run(timeout=30)
    assert not at.exception

    at.text_area(key="resume").set_value(SAMPLE_RESUME)
    at.text_area(key="job").set_value(SAMPLE_JOBS[0].text)
    next(b for b in at.button if b.label == "Run the scan").click().run(timeout=30)

    assert not at.exception
    assert "results" in at.session_state
    assert at.session_state["results"]["analysis"].score == pytest.approx(57, abs=5)


def test_app_asks_for_more_text_when_inputs_are_short():
    at = AppTest.from_file(APP).run(timeout=30)
    at.text_area(key="resume").set_value("too short")
    next(b for b in at.button if b.label == "Run the scan").click().run(timeout=30)
    assert at.warning
