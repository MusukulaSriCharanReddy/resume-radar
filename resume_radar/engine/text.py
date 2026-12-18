"""Text helpers shared by the engine. Pure functions, no I/O."""

from __future__ import annotations

import math
import re

STOPWORDS = frozenset(
    """a about above after again against all also am an and any are as at be because been before being below between both but by
    can could did do does doing down during each either etc few for from further had has have having he her here hers him his how
    i if in into is it its itself just let me more most my no nor not of off on once only or other our ours out over own per same
    she should so some such than that the their them then there these they this those through to too under until up upon us very
    via was we were what when where which while who whom why will with within without would you your yours e.g i.e""".split()
)

# Words that show up in nearly every job post and say nothing about the role.
# They are ignored when we pick "important keywords" out of a job description.
JD_NOISE = frozenset(
    """ability able across activities additional all applicant applicants apply applying benefits best bonus build building candidate
    candidates closely company competitive culture day degree demonstrated desired develop developing duties employer employment
    environment equal etc excellent experience experienced familiarity familiar fast-paced field full good great help high highly
    ideal ideally including job join key knowledge looking make must new nice offer opportunity opportunities paced part people plus
    position preferred proficiency proficient qualifications qualified related required requirements responsibilities responsible
    role salary skills solid strong successful support team teams time using well what who work working world year years you'll
    we're you're including within across based will strong understanding hands-on hands least minimum preferably equivalent
    ensure across various multiple other others new also get like want need needs within us our join better every fast
    week weekly daily currently pursuing earlier loves love talking small directly behind moves owns own curious through million
    day days things thing great clear help helps make makes using spot turn write pull run contribute participate partner
    improve maintain collaborate grad graduate""".split()
)

_REGEX_SPECIALS = re.compile(r"[.*+?^${}()|\[\]\\]")


def clean_text(text: str) -> str:
    """Normalise unicode punctuation and whitespace so regexes behave."""
    text = re.sub(r"\r\n?", "\n", text)
    text = re.sub("[\u2018\u2019\u201b]", "'", text)
    text = re.sub("[\u201c\u201d]", '"', text)
    text = re.sub("[\u2013\u2014\u2212]", "-", text)
    text = text.replace("\u00a0", " ")
    return re.sub(r"[ \t]+", " ", text)


def normalize(text: str) -> str:
    """Lowercased, punctuation-light version of the text used for matching."""
    text = clean_text(text).lower()
    text = re.sub(r"[^a-z0-9+#./&\-\s]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def escape_regex(text: str) -> str:
    """Escape regex symbols but leave spaces alone (term_regex handles those)."""
    return _REGEX_SPECIALS.sub(lambda m: "\\" + m.group(0), text)


def term_regex(phrase: str, case_sensitive: bool = False) -> re.Pattern[str]:
    """Build a regex that matches ``phrase`` as a whole term.

    The characters on either side must not be letters, digits, or the symbols
    that are part of tech names, so "C" does not match inside "C++" and "Java"
    does not match "JavaScript". Spaces inside the phrase also match hyphens,
    so "machine learning" finds "machine-learning".
    """
    body = re.sub(r"\\?\s+", r"[\\s\\-]+", escape_regex(phrase))
    pattern = rf"(?<![A-Za-z0-9+#&]){body}(?![A-Za-z0-9+#&]|\.[A-Za-z0-9])"
    return re.compile(pattern, 0 if case_sensitive else re.IGNORECASE)


def count_term(haystack: str, phrase: str, case_sensitive: bool = False) -> int:
    """How many times ``phrase`` appears in ``haystack`` as a whole term."""
    needle = phrase if case_sensitive else phrase.lower()
    return len(term_regex(needle, case_sensitive).findall(haystack))


_SUFFIXES = (
    "ational",
    "ization",
    "ations",
    "ation",
    "ments",
    "ment",
    "ness",
    "ings",
    "ing",
    "ies",
    "ied",
    "ers",
    "ed",
    "es",
    "er",
    "ly",
    "s",
)


def stem(word: str) -> str:
    """A very small suffix stripper. Good enough to match "managed" with "manage"."""
    w = word.lower()
    if len(w) <= 4:
        return w
    for suffix in _SUFFIXES:
        if w.endswith(suffix) and len(w) - len(suffix) >= 3:
            w = w[: -len(suffix)]
            if suffix in ("ies", "ied"):
                w += "y"
            break
    return w


def words(text: str) -> list[str]:
    """Split text into normalised words, trimming stray punctuation."""
    out = []
    for w in normalize(text).split(" "):
        w = re.sub(r"^[./\-&]+|[./\-&]+$", "", w)
        if w:
            out.append(w)
    return out


def word_count(text: str) -> int:
    """Count words that contain at least one letter or digit."""
    return sum(1 for w in clean_text(text).split() if re.search(r"[A-Za-z0-9]", w))


def round_half_up(value: float, digits: int = 0) -> float:
    """Round like a person would (2.5 -> 3), not like Python's banker's rounding."""
    factor = 10**digits
    return math.floor(value * factor + 0.5) / factor


def fmt_num(value: float | int) -> str:
    """Show 2.0 as "2" and 2.5 as "2.5"."""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)
