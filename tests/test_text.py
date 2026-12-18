from resume_radar.engine.text import count_term, fmt_num, round_half_up, stem


def test_does_not_match_java_inside_javascript():
    assert count_term("We use JavaScript daily", "java") == 0
    assert count_term("Java and JavaScript", "java") == 1


def test_does_not_match_c_inside_cpp_or_csharp():
    assert count_term("C++ and C# only", "C", case_sensitive=True) == 0
    assert count_term("Embedded C, C++", "C", case_sensitive=True) == 1


def test_treats_node_and_nodejs_as_different_terms():
    assert count_term("Built with Node.js", "node") == 0
    assert count_term("Built with Node.js", "node.js") == 1


def test_matches_multi_word_terms_across_spaces_and_hyphens():
    assert count_term("strong machine-learning background", "machine learning") == 1


def test_stem_matches_simple_word_forms():
    assert stem("managed") == stem("manages")
    assert stem("studies") == "study"


def test_rounding_and_number_format_match_what_people_expect():
    assert round_half_up(2.5) == 3
    assert round_half_up(0.25, 1) == 0.3
    assert fmt_num(2.0) == "2"
    assert fmt_num(2.5) == "2.5"
