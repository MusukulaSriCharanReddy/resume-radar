# Security Policy

Resume Radar is a Python app with no database and no accounts. Resumes are read in memory to score them and are never saved. We still care about issues such as:

- Anything that saves, logs or sends resume or job text anywhere, other than the opt-in AI coach going to Anthropic's API
- The AI coach sending data before consent, or leaking the user's API key anywhere other than Anthropic's API
- Cross-site scripting through pasted text or uploaded files (all user text must be escaped before it goes into HTML)
- Malicious PDF or DOCX files that crash or slow down the app
- Vulnerable dependencies that affect the shipped app

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private reporting instead: go to the **Security** tab of this repository and choose **Report a vulnerability**. We aim to reply within 7 days.
