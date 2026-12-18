import io

import pytest

from resume_radar.files import UnsupportedFileError, file_to_text


def test_reads_plain_text():
    assert file_to_text("resume.txt", b"Experience\n- Built things") == "Experience\n- Built things"


def test_reads_docx_paragraphs():
    docx = pytest.importorskip("docx")
    doc = docx.Document()
    doc.add_paragraph("Experience")
    doc.add_paragraph("- Built a React app used by 300 students")
    buf = io.BytesIO()
    doc.save(buf)
    text = file_to_text("resume.docx", buf.getvalue())
    assert "Built a React app used by 300 students" in text


def test_rejects_old_doc_files():
    with pytest.raises(UnsupportedFileError):
        file_to_text("resume.doc", b"")
