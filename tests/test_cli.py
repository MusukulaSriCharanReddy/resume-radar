import json

import pytest

from resume_radar.cli import main


def test_prints_a_readable_report(capsys):
    assert main(["examples/resume.txt", "examples/job-frontend-intern.txt"]) == 0
    out = capsys.readouterr().out
    assert "RESUME RADAR" in out
    assert "REALITY CHECK" in out


def test_prints_json(capsys):
    main(["examples/resume.txt", "examples/job-frontend-intern.txt", "--json"])
    data = json.loads(capsys.readouterr().out)
    assert 0 <= data["score"] <= 100
    assert "reality_check" in data


def test_explains_a_missing_file():
    with pytest.raises(SystemExit, match="file not found"):
        main(["nope.txt", "examples/job-frontend-intern.txt"])
