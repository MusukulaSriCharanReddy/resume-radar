"""The skills dictionary.

Each entry has a display name, a category, and a list of aliases that count
as the same skill. Aliases are matched as whole words, ignoring case, after
the text is normalised (see text.py).

Adding skills here is one of the easiest ways to contribute. Keep entries
alphabetical inside each category and use the spelling most job posts use.
"""

from __future__ import annotations

from dataclasses import dataclass, field

CATEGORIES = (
    "language",
    "frontend",
    "backend",
    "data",
    "ml",
    "cloud",
    "devops",
    "database",
    "mobile",
    "design",
    "testing",
    "practice",
    "soft",
)


@dataclass(frozen=True)
class Skill:
    name: str
    category: str
    aliases: list[str] = field(default_factory=list)
    # Match the name with its exact casing only. Use this for names that are
    # also everyday English words ("Go", "R", "Excel", "Swift").
    # Aliases are still matched ignoring case.
    case_sensitive: bool = False

    def variants(self) -> list[tuple[str, bool]]:
        """Every spelling of this skill, with whether it is case-sensitive."""
        return [(self.name, self.case_sensitive)] + [(a, False) for a in self.aliases]


SKILLS: list[Skill] = [
    # Languages
    Skill("C", "language", ["c language", "ansi c"], case_sensitive=True),
    Skill("C++", "language", ["cpp", "c plus plus"]),
    Skill("C#", "language", ["c sharp", "csharp"]),
    Skill("Go", "language", ["golang"], case_sensitive=True),
    Skill("Java", "language"),
    Skill("JavaScript", "language", ["js", "ecmascript", "es6"]),
    Skill("Kotlin", "language"),
    Skill("MATLAB", "language"),
    Skill("PHP", "language"),
    Skill("Python", "language", ["python3"]),
    Skill("R", "language", ["r language", "rstudio"], case_sensitive=True),
    Skill("Ruby", "language"),
    Skill("Rust", "language", case_sensitive=True),
    Skill("Scala", "language"),
    Skill("SQL", "language", ["t-sql", "pl/sql", "plsql", "tsql"]),
    Skill("Swift", "language", ["swiftui"], case_sensitive=True),
    Skill("TypeScript", "language", ["ts"]),
    Skill("Bash", "language", ["shell scripting", "bash scripting", "zsh"]),
    # Frontend
    Skill("Angular", "frontend", ["angularjs"]),
    Skill("CSS", "frontend", ["css3", "scss", "sass"]),
    Skill("HTML", "frontend", ["html5"]),
    Skill("Next.js", "frontend", ["nextjs", "next js"]),
    Skill("React", "frontend", ["react.js", "reactjs", "react js"]),
    Skill("Redux", "frontend", ["redux toolkit"]),
    Skill("Svelte", "frontend", ["sveltekit"]),
    Skill("Tailwind CSS", "frontend", ["tailwind", "tailwindcss"]),
    Skill("Vue", "frontend", ["vue.js", "vuejs", "nuxt"]),
    Skill("Webpack", "frontend", ["vite", "bundlers"]),
    Skill("Accessibility", "frontend", ["a11y", "wcag"]),
    # Backend
    Skill(".NET", "backend", ["dotnet", "asp.net", "asp.net core", ".net core"]),
    Skill("Django", "backend"),
    Skill("Express", "backend", ["express.js", "expressjs"], case_sensitive=True),
    Skill("FastAPI", "backend"),
    Skill("Flask", "backend"),
    Skill("GraphQL", "backend"),
    Skill("Node.js", "backend", ["node", "nodejs", "node js"]),
    Skill("REST APIs", "backend", ["restful", "rest api", "restful apis", "rest apis"]),
    Skill("Spring Boot", "backend", ["springboot", "spring framework"]),
    Skill("Microservices", "backend", ["microservice", "service oriented architecture", "soa"]),
    Skill("gRPC", "backend"),
    Skill("Kafka", "backend", ["apache kafka"]),
    Skill("RabbitMQ", "backend"),
    # Databases
    Skill("MongoDB", "database", ["mongo"]),
    Skill("MySQL", "database"),
    Skill("PostgreSQL", "database", ["postgres", "psql"]),
    Skill("Redis", "database"),
    Skill("DynamoDB", "database"),
    Skill("Elasticsearch", "database", ["elastic search", "opensearch"]),
    Skill("Firebase", "database", ["firestore"]),
    Skill("NoSQL", "database"),
    # Data
    Skill(
        "Excel", "data", ["microsoft excel", "ms excel", "spreadsheets", "vlookup", "pivot tables"], case_sensitive=True
    ),
    Skill("Pandas", "data"),
    Skill("NumPy", "data"),
    Skill("Power BI", "data", ["powerbi"]),
    Skill("Tableau", "data"),
    Skill("Apache Spark", "data", ["pyspark", "spark sql"]),
    Skill("Airflow", "data", ["apache airflow"]),
    Skill("dbt", "data"),
    Skill("ETL", "data", ["elt", "data pipelines", "data pipeline"]),
    Skill("Data Visualization", "data", ["data visualisation", "dashboards", "dashboarding"]),
    Skill("Statistics", "data", ["statistical analysis", "hypothesis testing", "a/b testing", "ab testing"]),
    Skill("Snowflake", "data"),
    Skill("BigQuery", "data"),
    # ML / AI
    Skill("Machine Learning", "ml", ["ml"]),
    Skill("Deep Learning", "ml", ["neural networks"]),
    Skill("PyTorch", "ml", ["torch"]),
    Skill("TensorFlow", "ml", ["keras"]),
    Skill("scikit-learn", "ml", ["sklearn", "scikit learn"]),
    Skill("NLP", "ml", ["natural language processing"]),
    Skill("Computer Vision", "ml", ["opencv"]),
    Skill("LLMs", "ml", ["llm", "large language models", "generative ai", "genai", "gen ai"]),
    Skill("RAG", "ml", ["retrieval augmented generation", "vector databases", "vector database"]),
    Skill("MLOps", "ml", ["ml ops", "mlflow"]),
    # Cloud
    Skill("AWS", "cloud", ["amazon web services", "ec2", "s3", "lambda"]),
    Skill("Azure", "cloud", ["microsoft azure"]),
    Skill("GCP", "cloud", ["google cloud", "google cloud platform"]),
    Skill("Serverless", "cloud"),
    # DevOps
    Skill(
        "CI/CD",
        "devops",
        [
            "ci cd",
            "continuous integration",
            "continuous delivery",
            "continuous deployment",
            "github actions",
            "jenkins",
            "gitlab ci",
        ],
    ),
    Skill("Docker", "devops", ["containerization", "docker compose"]),
    Skill("Git", "devops", ["github", "gitlab", "version control"]),
    Skill("Kubernetes", "devops", ["k8s", "eks", "gke", "aks"]),
    Skill("Linux", "devops", ["unix", "ubuntu"]),
    Skill("Terraform", "devops", ["infrastructure as code", "iac"]),
    Skill("Monitoring", "devops", ["observability", "prometheus", "grafana", "datadog"]),
    # Mobile
    Skill("Android", "mobile"),
    Skill("iOS", "mobile"),
    Skill("React Native", "mobile"),
    Skill("Flutter", "mobile", ["dart"]),
    # Design
    Skill("Figma", "design"),
    Skill("UI Design", "design", ["ui", "user interface design", "visual design"]),
    Skill("UX Research", "design", ["ux", "user research", "usability testing", "user experience"]),
    Skill("Prototyping", "design", ["wireframing", "wireframes", "prototypes"]),
    Skill("Design Systems", "design", ["design system", "component library"]),
    Skill("Adobe Creative Suite", "design", ["photoshop", "illustrator", "adobe xd"]),
    # Testing
    Skill("Unit Testing", "testing", ["unit tests", "jest", "vitest", "pytest", "junit", "mocha"]),
    Skill("End-to-end Testing", "testing", ["e2e", "cypress", "playwright", "selenium"]),
    Skill("TDD", "testing", ["test driven development", "test-driven development"]),
    # Practices
    Skill("Agile", "practice", ["scrum", "kanban", "sprint planning"]),
    Skill("Data Structures & Algorithms", "practice", ["data structures", "algorithms", "dsa"]),
    Skill("System Design", "practice", ["distributed systems", "scalability", "software architecture"]),
    Skill("OOP", "practice", ["object oriented programming", "object-oriented programming", "object oriented design"]),
    Skill("Security", "practice", ["cybersecurity", "owasp", "authentication", "oauth"]),
    Skill("Code Review", "practice", ["code reviews"]),
    Skill("Product Management", "practice", ["roadmap", "roadmapping", "product roadmap", "prds"]),
    Skill("SEO", "practice", ["search engine optimization"]),
    # Soft skills
    Skill("Communication", "soft", ["communication skills", "written communication", "verbal communication"]),
    Skill("Collaboration", "soft", ["teamwork", "cross-functional", "cross functional", "team player"]),
    Skill("Leadership", "soft", ["mentoring", "mentorship", "led a team"]),
    Skill("Problem Solving", "soft", ["problem-solving", "analytical skills", "critical thinking"]),
    Skill("Stakeholder Management", "soft", ["stakeholders", "stakeholder communication"]),
    Skill("Time Management", "soft", ["prioritization", "prioritisation"]),
]

SKILLS_BY_NAME: dict[str, Skill] = {s.name: s for s in SKILLS}
