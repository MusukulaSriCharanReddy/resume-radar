# Security Policy

Resume Radar runs entirely in the browser and has no backend, so most classic server risks do not apply. We still care about issues such as:

- Anything that could send resume or job text off the device, other than the opt-in AI coach going to Anthropic's API
- The AI coach sending data before consent, or leaking the user's API key anywhere other than Anthropic's API
- Cross-site scripting through pasted text or uploaded files
- Vulnerable dependencies that affect the shipped app

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private reporting instead: go to the **Security** tab of this repository and choose **Report a vulnerability**. We aim to reply within 7 days.
