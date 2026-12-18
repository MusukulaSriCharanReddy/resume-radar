"""Turn an uploaded resume file (PDF, DOCX, TXT or Markdown) into plain text.

Everything happens in memory on the machine running Resume Radar.
"""

from __future__ import annotations

import io
from pathlib import Path


class UnsupportedFileError(ValueError):
    """Raised for file types we cannot read."""


def file_to_text(name: str, data: bytes) -> str:
    """Read the text out of a file, choosing the reader from its extension."""
    suffix = Path(name).suffix.lower()
    if suffix == ".pdf":
        return pdf_to_text(data)
    if suffix == ".docx":
        return docx_to_text(data)
    if suffix == ".doc":
        raise UnsupportedFileError("Old .doc files are not supported. Save it as .docx or PDF and try again.")
    return data.decode("utf-8", errors="replace")


def pdf_to_text(data: bytes) -> str:
    from pypdf import PdfReader  # imported here so the CLI works without it

    reader = PdfReader(io.BytesIO(data))
    pages = [page.extract_text(extraction_mode="layout") or "" for page in reader.pages]
    # Layout mode keeps lines in reading order but pads them with spaces.
    lines = [line.strip() for page in pages for line in page.splitlines()]
    return "\n".join(line for line in lines if line)


def docx_to_text(data: bytes) -> str:
    from docx import Document  # python-docx

    doc = Document(io.BytesIO(data))
    lines = [p.text for p in doc.paragraphs]
    for table in doc.tables:
        for row in table.rows:
            lines.append(" | ".join(cell.text for cell in row.cells))
    return "\n".join(lines)
