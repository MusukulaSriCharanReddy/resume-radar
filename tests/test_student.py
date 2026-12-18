from resume_radar import analyze
from resume_radar.engine import detect_student, parse_resume


def test_detects_a_student_resume(resume, today):
    _, sections = parse_resume(resume)
    assert detect_student(resume, sections, today).is_student


def test_does_not_flag_an_experienced_professional(today):
    pro = "Experience\nSenior Engineer, Acme, Jan 2015 - Present\n- Led a team of 8\nEducation\nBS Computer Science 2010 - 2014"
    _, sections = parse_resume(pro)
    assert not detect_student(pro, sections, today).is_student


def test_internships_and_projects_stand_in_for_one_or_two_years(resume, today):
    jd = "Analyst\nRequirements\n- 1+ years of experience with SQL"
    as_student = analyze(resume, jd, today=today)
    forced_off = analyze(resume, jd, today=today, student=False)
    assert as_student.area("experience").score > forced_off.area("experience").score


def test_adds_student_specific_fixes(jobs, today):
    r = analyze("Education\nBS CS, Expected May 2027\nSkills\nPython", jobs["frontend-intern"], today=today)
    ids = {s.id for s in r.suggestions}
    assert {"student-projects", "student-internship", "student-activities"} <= ids
