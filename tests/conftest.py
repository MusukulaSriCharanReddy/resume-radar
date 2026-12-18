from datetime import date

import pytest

from resume_radar.data.samples import SAMPLE_JOBS, SAMPLE_RESUME

# Pin "today" so date math gives the same answer on every machine.
TODAY = date(2026, 12, 17)


@pytest.fixture
def today() -> date:
    return TODAY


@pytest.fixture
def resume() -> str:
    return SAMPLE_RESUME


@pytest.fixture
def jobs() -> dict[str, str]:
    return {job.id: job.text for job in SAMPLE_JOBS}
