import json

import anthropic
import httpx2 as httpx

from resume_radar import analyze, reality_check
from resume_radar.ai_coach import AI_MODEL, redact_contact, run_ai_reality

ANSWER = {
    "reality": "ok",
    "hireable_now": "stretch",
    "strengths": ["React"],
    "gaps_today": [],
    "future_skills": [],
    "ninety_day_plan": [],
    "project_ideas": [],
    "bullet_rewrites": [],
}


def test_redacts_email_and_phone():
    assert redact_contact("a.b@x.com | +1 555 013 2290") == "[email] | [phone]"


def test_sends_one_grounded_structured_request_and_parses_the_answer(resume, jobs, today):
    seen: dict = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        seen["headers"] = request.headers
        seen["body"] = json.loads(request.content)
        message = {
            "id": "msg_1",
            "type": "message",
            "role": "assistant",
            "model": AI_MODEL,
            "content": [{"type": "text", "text": json.dumps(ANSWER)}],
            "stop_reason": "end_turn",
            "stop_sequence": None,
            "usage": {"input_tokens": 1, "output_tokens": 1},
        }
        return httpx.Response(200, json=message)

    client = anthropic.Anthropic(
        api_key="sk-ant-test", http_client=httpx.Client(transport=httpx.MockTransport(handler))
    )
    jd = jobs["frontend-intern"]
    analysis = analyze(resume, jd, today=today)
    out = run_ai_reality(
        api_key="sk-ant-test",
        resume=resume,
        jd=jd,
        analysis=analysis,
        reality=reality_check(resume, jd, analysis.score),
        redact=True,
        client=client,
    )

    assert out["hireable_now"] == "stretch"
    assert "/v1/messages" in seen["url"]
    assert seen["body"]["model"] == "claude-opus-5-5"
    assert seen["body"]["output_config"]["format"]["type"] == "json_schema"
    assert "World Economic Forum" in seen["body"]["system"]
    sent = json.dumps(seen["body"]["messages"])
    assert "alex.rivera@example.com" not in sent
    assert "[email]" in sent
    auth = f"{seen['headers'].get('x-api-key')} {seen['headers'].get('authorization')}"
    assert "sk-ant-test" in auth
