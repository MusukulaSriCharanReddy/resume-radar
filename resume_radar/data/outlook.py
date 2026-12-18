"""Job-market outlook data used by the Reality Check.

Every number here comes from a public source listed in SOURCES, and every
claim links back to one. When you update a figure, update ``checked`` too.
See docs/SOURCES.md for how to add or refresh a source.
"""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True)
class Source:
    id: str
    publisher: str
    title: str
    year: int
    url: str
    checked: str  # when a contributor last checked the figures we quote


@dataclass(frozen=True)
class Evidence:
    source: str  # a Source id
    fact: str  # a short, accurate paraphrase of what the source says


@dataclass(frozen=True)
class LearnLink:
    label: str
    url: str


@dataclass(frozen=True)
class FutureSkill:
    """A cross-cutting skill that sources say is rising.

    ``detect`` lists resume terms that count as evidence the resume already
    shows the skill (matched as whole words, ignoring case).
    """

    id: str
    name: str
    why: str
    detect: list[str]
    evidence: list[Evidence]
    first_step: str
    learn: list[LearnLink] = field(default_factory=list)


@dataclass(frozen=True)
class Growth:
    percent: int
    period: str
    source: str
    label: str


@dataclass(frozen=True)
class MedianPay:
    usd: int
    year: str
    source: str


@dataclass(frozen=True)
class RoleOutlook:
    """A role family with a BLS outlook and the skills that matter most next."""

    id: str
    name: str
    match: list[str]  # lowercase phrases that identify this role in a job post
    growth: Growth | None
    median_pay: MedianPay | None
    ai_note: Evidence  # a short, sourced note on how AI changes the role
    priorities: list[str]  # FUTURE_SKILLS ids that matter most for this role
    next_skills: list[str]  # concrete skills to add next, using skills-dictionary names


SOURCES: list[Source] = [
    Source(
        id="wef-2025",
        publisher="World Economic Forum",
        title="The Future of Jobs Report 2025",
        year=2025,
        url="https://www.weforum.org/publications/the-future-of-jobs-report-2025/",
        checked="2026-12-17",
    ),
    Source(
        id="bls-ooh",
        publisher="U.S. Bureau of Labor Statistics",
        title="Occupational Outlook Handbook (projections 2025–35, pay May 2025)",
        year=2026,
        url="https://www.bls.gov/ooh/",
        checked="2026-12-17",
    ),
    Source(
        id="bls-ai-2026",
        publisher="U.S. Bureau of Labor Statistics",
        title="Artificial intelligence, information technology, and employment, 2024–34",
        year=2026,
        url="https://www.bls.gov/opub/ted/2026/artificial-intelligence-information-technology-and-employment-2024-34.htm",
        checked="2026-12-17",
    ),
    Source(
        id="nace-2026",
        publisher="National Association of Colleges and Employers",
        title="Job Outlook 2026 Spring Update",
        year=2026,
        url="https://naceweb.org/about-us/press/2026/the-high-impact-skills-college-students-should-showcase-on-their-resumes",
        checked="2026-12-17",
    ),
    Source(
        id="so-2025",
        publisher="Stack Overflow",
        title="2025 Developer Survey: AI",
        year=2025,
        url="https://survey.stackoverflow.co/2025/ai",
        checked="2026-12-17",
    ),
    Source(
        id="linkedin-2026",
        publisher="LinkedIn",
        title="Skills on the Rise 2026",
        year=2026,
        url="https://news.linkedin.com/2026/Skills-on-the-rise-2026",
        checked="2026-12-17",
    ),
]

FUTURE_SKILLS: list[FutureSkill] = [
    FutureSkill(
        id="ai-literacy",
        name="Working with AI tools",
        why="AI and big data is the fastest-growing skill employers name, and most developers already use AI tools at work. Knowing how to use them well, and when not to trust them, is becoming a baseline expectation.",
        detect=[
            "llm",
            "llms",
            "large language model",
            "generative ai",
            "genai",
            "gen ai",
            "chatgpt",
            "copilot",
            "github copilot",
            "prompt engineering",
            "prompting",
            "openai api",
            "anthropic api",
            "claude",
            "gemini",
            "langchain",
            "rag",
            "hugging face",
            "huggingface",
            "ai-assisted",
            "ai assisted",
            "cursor",
        ],
        evidence=[
            Evidence("wef-2025", "Employers rank AI and big data as the fastest-growing skill to 2030."),
            Evidence(
                "so-2025",
                "84% of developers use or plan to use AI tools; 51% of professional developers use them daily.",
            ),
            Evidence(
                "linkedin-2026",
                "Prompt engineering, large language models and AI business strategy are named among rising skills.",
            ),
        ],
        first_step="Build one small project that calls an AI model, and write a bullet about what you checked by hand and why.",
        learn=[
            LearnLink("Elements of AI (free course)", "https://www.elementsofai.com/"),
            LearnLink("CS50’s Introduction to AI with Python", "https://cs50.harvard.edu/ai/"),
            LearnLink("Learn Prompting (free guide)", "https://learnprompting.org/"),
        ],
    ),
    FutureSkill(
        id="verify-ai",
        name="Checking and debugging AI output",
        why='Trust in AI output is low: almost half of developers distrust its accuracy and the top frustration is answers that are "almost right". People who can test, review and fix that output stay valuable.',
        detect=[
            "code review",
            "code reviews",
            "jest",
            "pytest",
            "vitest",
            "junit",
            "cypress",
            "playwright",
            "fixed bugs",
            "bug fixes",
            "unit testing",
            "unit tests",
            "testing",
            "debugging",
            "debugged",
            "test-driven",
            "tdd",
            "qa",
            "quality assurance",
            "validation",
            "validated",
            "evaluation",
            "evals",
        ],
        evidence=[
            Evidence(
                "so-2025",
                "46% of developers distrust the accuracy of AI tools; 66% say their top frustration is AI answers that are almost right, but not quite.",
            )
        ],
        first_step="Add tests to one of your projects and mention the coverage or the bugs they caught.",
        learn=[
            LearnLink("The Missing Semester of Your CS Education (MIT)", "https://missing.csail.mit.edu/"),
            LearnLink(
                "Testing JavaScript (MDN guide)",
                "https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Testing",
            ),
        ],
    ),
    FutureSkill(
        id="data-literacy",
        name="Data and analytical thinking",
        why="Analytical thinking is the core skill most employers call essential, and data roles are among the fastest-growing jobs.",
        detect=[
            "sql",
            "excel",
            "pandas",
            "statistics",
            "statistical",
            "data analysis",
            "analytics",
            "tableau",
            "power bi",
            "a/b testing",
            "dashboards",
            "dashboard",
            "regression",
            "numpy",
            "r language",
            "kaggle",
        ],
        evidence=[
            Evidence(
                "wef-2025", "About 7 in 10 companies consider analytical thinking an essential core skill in 2025."
            ),
            Evidence("bls-ooh", "Data scientist jobs are projected to grow 35% from 2025 to 2035."),
        ],
        first_step="Analyse a public dataset you care about and put one clear finding, with a number, on your resume.",
        learn=[
            LearnLink("Kaggle Learn (free micro-courses)", "https://www.kaggle.com/learn"),
            LearnLink("Khan Academy Statistics", "https://www.khanacademy.org/math/statistics-probability"),
        ],
    ),
    FutureSkill(
        id="security",
        name="Security basics",
        why="Networks and cybersecurity is the second fastest-growing skill area, and security analyst jobs are growing far faster than average.",
        detect=[
            "security",
            "cybersecurity",
            "owasp",
            "authentication",
            "oauth",
            "encryption",
            "penetration testing",
            "pentest",
            "ctf",
            "vulnerability",
            "secure coding",
            "jwt",
            "network security",
            "comptia security+",
            "security+",
        ],
        evidence=[
            Evidence("wef-2025", "Networks and cybersecurity is the second fastest-growing skill to 2030."),
            Evidence("bls-ooh", "Information security analyst jobs are projected to grow 21% from 2025 to 2035."),
        ],
        first_step="Add login, input validation and the OWASP Top 10 checks to a project, or try a beginner capture-the-flag.",
        learn=[
            LearnLink("OWASP Top 10", "https://owasp.org/www-project-top-ten/"),
            LearnLink(
                "Cisco NetAcad: Introduction to Cybersecurity",
                "https://www.netacad.com/courses/introduction-to-cybersecurity",
            ),
        ],
    ),
    FutureSkill(
        id="tech-literacy",
        name="Cloud and modern tooling",
        why="Technological literacy is the third fastest-growing skill. Shipping something real (deployed, versioned, automated) shows it better than any course list.",
        detect=[
            "aws",
            "azure",
            "gcp",
            "google cloud",
            "docker",
            "kubernetes",
            "ci/cd",
            "github actions",
            "deployed",
            "vercel",
            "netlify",
            "firebase",
            "linux",
            "git",
            "terraform",
            "serverless",
        ],
        evidence=[Evidence("wef-2025", "Technological literacy is the third fastest-growing skill to 2030.")],
        first_step="Deploy one project publicly with an automated build, and link it on your resume.",
        learn=[
            LearnLink("freeCodeCamp", "https://www.freecodecamp.org/"),
            LearnLink("GitHub Skills (free interactive courses)", "https://learn.github.com/skills"),
        ],
    ),
    FutureSkill(
        id="creative-thinking",
        name="Creative problem solving",
        why="Creative thinking is one of the fastest-rising skills. As AI handles routine work, people who frame problems and invent new approaches stand out. Employers also rank problem solving among the top skills they want to see on student resumes.",
        detect=[
            "hackathon",
            "founded",
            "invented",
            "designed",
            "prototype",
            "prototyped",
            "research",
            "published",
            "patent",
            "competition",
            "won",
            "winner",
            "side project",
            "startup",
            "problem solving",
            "problem-solving",
        ],
        evidence=[
            Evidence("wef-2025", "Creative thinking is among the fastest-growing skills to 2030."),
            Evidence(
                "nace-2026",
                "Employers name problem solving among the top skills they seek on college students’ resumes.",
            ),
        ],
        first_step="Join a hackathon or start a small project that solves a real problem for people you know.",
        learn=[
            LearnLink("Major League Hacking events", "https://mlh.io/"),
            LearnLink("Stanford d.school resources", "https://dschool.stanford.edu/resources"),
        ],
    ),
    FutureSkill(
        id="collaboration",
        name="Teamwork and communication",
        why="Teamwork and communication top the list of what employers want on student resumes, and LinkedIn sees cross-functional collaboration and stakeholder communication rising.",
        detect=[
            "team",
            "teamwork",
            "collaborated",
            "collaboration",
            "cross-functional",
            "presented",
            "presentation",
            "mentored",
            "mentor",
            "led",
            "stakeholders",
            "stakeholder",
            "communication",
            "workshop",
            "taught",
            "tutored",
            "teaching assistant",
            "public speaking",
        ],
        evidence=[
            Evidence(
                "nace-2026",
                "Employers most want candidates who can work in a team, solve problems and communicate effectively.",
            ),
            Evidence(
                "linkedin-2026",
                "Cross-functional collaboration and executive and stakeholder communication are named among rising skills.",
            ),
        ],
        first_step="Rewrite one bullet to show who you worked with and what you communicated, for example a demo or a write-up.",
        learn=[LearnLink("Toastmasters (find a club)", "https://www.toastmasters.org/find-a-club")],
    ),
    FutureSkill(
        id="adaptability",
        name="Learning fast and adapting",
        why="Employers expect 39% of key skills to change by 2030. Curiosity, lifelong learning, resilience and flexibility are all on the fastest-growing list, so show that you pick things up quickly.",
        detect=[
            "self-taught",
            "self taught",
            "certification",
            "certified",
            "certificate",
            "coursera",
            "edx",
            "udemy",
            "learned",
            "picked up",
            "bootcamp",
            "open source",
            "open-source",
            "contributor",
            "contributed",
        ],
        evidence=[
            Evidence("wef-2025", "Employers expect 39% of workers’ key skills to change by 2030."),
            Evidence(
                "wef-2025",
                "Curiosity and lifelong learning, and resilience, flexibility and agility are among the fastest-growing skills.",
            ),
        ],
        first_step="Make one open source contribution or finish a short certificate, and say what you learned in a bullet.",
        learn=[
            LearnLink("Good First Issue (find beginner issues)", "https://goodfirstissue.dev/"),
            LearnLink("First Contributions guide", "https://github.com/firstcontributions/first-contributions"),
        ],
    ),
]

ROLE_OUTLOOKS: list[RoleOutlook] = [
    RoleOutlook(
        id="ml",
        name="Machine learning and AI",
        match=[
            "machine learning",
            "ml engineer",
            "ai engineer",
            "applied scientist",
            "deep learning",
            "llm",
            "mlops",
            "nlp engineer",
            "computer vision",
        ],
        growth=Growth(percent=35, period="2025–35", source="bls-ooh", label="Data scientists"),
        median_pay=MedianPay(usd=120230, year="May 2025", source="bls-ooh"),
        ai_note=Evidence(
            "wef-2025", "AI and machine learning specialists are among the fastest-growing jobs by percentage."
        ),
        priorities=["ai-literacy", "verify-ai", "data-literacy", "tech-literacy"],
        next_skills=["LLMs", "RAG", "MLOps", "PyTorch", "Statistics", "Docker"],
    ),
    RoleOutlook(
        id="data",
        name="Data and analytics",
        match=[
            "data scientist",
            "data analyst",
            "business analyst",
            "analytics",
            "business intelligence",
            "bi analyst",
            "data engineer",
            "operations research",
            "quantitative",
        ],
        growth=Growth(percent=35, period="2025–35", source="bls-ooh", label="Data scientists"),
        median_pay=MedianPay(usd=120230, year="May 2025", source="bls-ooh"),
        ai_note=Evidence("wef-2025", "Big data specialists are among the fastest-growing jobs by percentage."),
        priorities=["data-literacy", "ai-literacy", "verify-ai", "collaboration"],
        next_skills=["SQL", "Python", "Statistics", "Data Visualization", "dbt", "LLMs"],
    ),
    RoleOutlook(
        id="security",
        name="Cybersecurity",
        match=["security", "cyber", "soc analyst", "penetration", "infosec", "threat"],
        growth=Growth(percent=21, period="2025–35", source="bls-ooh", label="Information security analysts"),
        median_pay=MedianPay(usd=129180, year="May 2025", source="bls-ooh"),
        ai_note=Evidence("wef-2025", "Networks and cybersecurity is the second fastest-growing skill to 2030."),
        priorities=["security", "tech-literacy", "ai-literacy", "adaptability"],
        next_skills=["Security", "Linux", "AWS", "Monitoring", "Python", "Bash"],
    ),
    RoleOutlook(
        id="software",
        name="Software engineering",
        match=[
            "software engineer",
            "software developer",
            "backend",
            "back-end",
            "frontend",
            "front-end",
            "full stack",
            "full-stack",
            "web developer",
            "mobile developer",
            "ios developer",
            "android developer",
            "developer",
            "engineer",
            "sde",
            "programmer",
        ],
        growth=Growth(percent=10, period="2025–35", source="bls-ooh", label="Software developers"),
        median_pay=MedianPay(usd=135980, year="May 2025", source="bls-ooh"),
        ai_note=Evidence(
            "bls-ai-2026",
            "BLS expects AI adoption to fuel strong job growth in computer occupations, with software developers adding the most jobs among them.",
        ),
        priorities=["ai-literacy", "verify-ai", "tech-literacy", "security"],
        next_skills=["TypeScript", "Unit Testing", "CI/CD", "Docker", "System Design", "LLMs"],
    ),
    RoleOutlook(
        id="design",
        name="Product and UX design",
        match=["designer", "ux", "ui", "product design", "interaction design", "user research"],
        growth=Growth(percent=6, period="2025–35", source="bls-ooh", label="Web and digital interface designers"),
        median_pay=MedianPay(usd=104000, year="May 2025", source="bls-ooh"),
        ai_note=Evidence(
            "wef-2025", "Creative thinking is among the fastest-growing skills as routine work is automated."
        ),
        priorities=["creative-thinking", "ai-literacy", "collaboration", "data-literacy"],
        next_skills=["Figma", "UX Research", "Prototyping", "Accessibility", "Design Systems", "HTML"],
    ),
    RoleOutlook(
        id="business",
        name="Business, marketing and operations",
        match=[
            "marketing",
            "market research",
            "product manager",
            "operations",
            "consultant",
            "sales",
            "growth",
            "project manager",
            "coordinator",
        ],
        growth=Growth(percent=7, period="2025–35", source="bls-ooh", label="Market research analysts"),
        median_pay=MedianPay(usd=78760, year="May 2025", source="bls-ooh"),
        ai_note=Evidence(
            "linkedin-2026",
            "AI business strategy, go-to-market strategy and stakeholder communication are named among rising skills.",
        ),
        priorities=["data-literacy", "ai-literacy", "collaboration", "creative-thinking"],
        next_skills=["Excel", "SQL", "Data Visualization", "Stakeholder Management", "LLMs", "SEO"],
    ),
    RoleOutlook(
        id="support",
        name="Customer support and administration",
        match=[
            "customer service",
            "customer support",
            "support specialist",
            "help desk",
            "administrative",
            "data entry",
            "receptionist",
            "clerk",
        ],
        growth=None,
        median_pay=None,
        ai_note=Evidence(
            "bls-ai-2026",
            "BLS projects customer service representative jobs to decline 5.5% from 2024 to 2034 as AI raises productivity in some office roles.",
        ),
        priorities=["ai-literacy", "data-literacy", "tech-literacy", "adaptability"],
        next_skills=["Excel", "SQL", "LLMs", "Communication", "Problem Solving"],
    ),
]

# Facts shown in the student section.
STUDENT_FACTS: list[Evidence] = [
    Evidence(
        "nace-2026",
        "When two candidates are equally qualified, employers overwhelmingly choose the one with internship experience.",
    ),
    Evidence(
        "nace-2026",
        "Recruiting is increasingly based on skills that carry over to the workplace rather than GPA and major alone.",
    ),
    Evidence(
        "wef-2025",
        "About 170 million new jobs are expected this decade and 92 million displaced, a net gain of 78 million.",
    ),
]


def source_by_id(source_id: str) -> Source | None:
    return next((s for s in SOURCES if s.id == source_id), None)
