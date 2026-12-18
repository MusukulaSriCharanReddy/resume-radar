"""Sample job descriptions and a sample resume so people can try the tool in
one click. Every company and person here is made up."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class SampleJob:
    id: str
    title: str
    company: str
    tag: str
    text: str


SAMPLE_JOBS: list[SampleJob] = [
    SampleJob(
        id="frontend-intern",
        title="Frontend Developer Intern",
        company="Lumen Labs",
        tag="Internship",
        text="""\
Frontend Developer Intern - Lumen Labs

About the role
You will join our product team to build fast, accessible interfaces used by 200,000 students every week.

What you'll do
- Build reusable UI components in React and TypeScript
- Turn Figma designs into responsive, accessible pages
- Write unit tests and fix bugs reported by users
- Work with designers and backend engineers on REST APIs

Requirements
- Currently pursuing a degree in Computer Science or a related field
- Solid JavaScript, HTML and CSS fundamentals
- Experience with React through coursework, internships or personal projects
- Familiarity with Git and code review
- Good communication and collaboration skills

Nice to have
- Next.js or Tailwind CSS
- Experience with accessibility (WCAG)
- A portfolio or GitHub with projects you have shipped
""",
    ),
    SampleJob(
        id="data-analyst",
        title="Junior Data Analyst",
        company="Northwind Retail",
        tag="Full-time",
        text="""\
Junior Data Analyst - Northwind Retail

We are looking for a curious analyst to help our merchandising team make better decisions with data.

Responsibilities
- Write SQL queries to pull and clean sales and inventory data
- Build dashboards in Tableau or Power BI for weekly business reviews
- Analyze customer behaviour and run A/B testing on promotions
- Present insights and recommendations to stakeholders
- Automate recurring reports with Python and Pandas

Qualifications
- 1+ years of experience in an analytics role or internship
- Strong SQL and Excel skills
- Working knowledge of Python for data analysis
- Understanding of statistics and forecasting
- Clear written and verbal communication

Preferred
- Experience with dbt or Snowflake
- Retail or e-commerce domain knowledge
""",
    ),
    SampleJob(
        id="ml-engineer",
        title="Machine Learning Engineer, New Grad",
        company="Quanta Health",
        tag="New grad",
        text="""\
Machine Learning Engineer, New Grad - Quanta Health

Quanta builds models that help clinicians spot risk earlier. You will train, evaluate and deploy models that run in production.

What you'll do
- Train and evaluate deep learning models with PyTorch
- Build data pipelines for model training and evaluation
- Deploy models as APIs with FastAPI and Docker on AWS
- Monitor model performance and data drift in production
- Collaborate with clinicians and product managers

Requirements
- BS or MS in Computer Science, Statistics or a related field
- Strong Python and machine learning fundamentals
- Experience with PyTorch or TensorFlow
- Understanding of model evaluation, statistics and experiment design
- Experience with Git and Linux

Bonus
- NLP or LLMs experience
- MLOps tools such as MLflow
- Kubernetes
""",
    ),
    SampleJob(
        id="backend-engineer",
        title="Backend Engineer",
        company="Parcelpath",
        tag="2+ yrs",
        text="""\
Backend Engineer - Parcelpath

Parcelpath moves a million parcels a day. Our backend team owns the APIs and services behind tracking, routing and payments.

Responsibilities
- Design and build scalable microservices in Go or Java
- Own REST APIs and event pipelines on Kafka
- Model data in PostgreSQL and Redis
- Improve reliability, monitoring and on-call tooling
- Participate in code review and system design discussions

Requirements
- 2+ years of professional experience building backend services
- Proficiency in Go, Java or Python
- Experience with SQL databases and caching
- Experience with Docker, Kubernetes and CI/CD
- Understanding of distributed systems

Nice to have
- AWS or GCP
- Terraform
- Payments or logistics domain experience
""",
    ),
    SampleJob(
        id="product-designer",
        title="Product Designer",
        company="Fernleaf",
        tag="Entry level",
        text="""\
Product Designer - Fernleaf

Fernleaf helps small farms sell directly to local buyers. We need a designer who loves talking to users.

What you'll do
- Run user research and usability testing with farmers and buyers
- Design flows, wireframes and high-fidelity prototypes in Figma
- Contribute to and maintain our design system
- Partner with engineers to ship and measure features

Requirements
- A portfolio that shows your process, from research to shipped design
- Strong Figma and prototyping skills
- Understanding of accessibility and visual design
- Clear communication and collaboration with cross-functional teams

Nice to have
- Basic HTML and CSS
- Experience designing for mobile
""",
    ),
]

SAMPLE_RESUME = """\
Alex Rivera
alex.rivera@example.com | +1 555 013 2290 | linkedin.com/in/alexrivera-dev | github.com/alexrivera-dev

Education
B.S. Computer Science, State University - Expected May 2027
GPA 3.6/4.0. Coursework: Data Structures, Algorithms, Databases, Human-Computer Interaction

Experience
Web Development Intern, Campus Media Lab - Jun 2025 - Aug 2025
- Built a React component library used across 4 department websites
- Worked on the event calendar page and fixed bugs
- Responsible for updating content and writing documentation
- Reduced page load time by 35% by lazy-loading images and code-splitting

Teaching Assistant, Intro to Programming - Jan 2025 - May 2025
- Helped students with Python assignments during office hours
- Graded weekly labs for a class of 120 students

Projects
StudySync - real-time study group planner
- Developed a full-stack web app with React, Node.js and MongoDB
- Implemented authentication and group chat with WebSockets
- Deployed with Docker, 300+ students signed up in the first month

Budget Buddy - personal finance tracker
- Made a mobile-friendly app to track expenses with charts
- I designed the UI in Figma and ran 5 user interviews

Skills
Languages: JavaScript, TypeScript, Python, Java, SQL
Frameworks: React, Node.js, Express
Tools: Git, Docker, Figma, Jest
"""
