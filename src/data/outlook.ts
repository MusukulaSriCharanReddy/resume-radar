/**
 * Job-market outlook data used by the Reality Check.
 *
 * Every number here comes from a public source listed in SOURCES, and every
 * claim links back to one. When you update a figure, update `checked` too.
 * See docs/SOURCES.md for how to add or refresh a source.
 */

export interface Source {
  id: string;
  publisher: string;
  title: string;
  year: number;
  url: string;
  /** When a contributor last checked the figures we quote. */
  checked: string;
}

export const SOURCES: Source[] = [
  {
    id: 'wef-2025',
    publisher: 'World Economic Forum',
    title: 'The Future of Jobs Report 2025',
    year: 2025,
    url: 'https://www.weforum.org/publications/the-future-of-jobs-report-2025/',
    checked: '2026-12-17',
  },
  {
    id: 'bls-ooh',
    publisher: 'U.S. Bureau of Labor Statistics',
    title: 'Occupational Outlook Handbook (projections 2025–35, pay May 2025)',
    year: 2026,
    url: 'https://www.bls.gov/ooh/',
    checked: '2026-12-17',
  },
  {
    id: 'bls-ai-2026',
    publisher: 'U.S. Bureau of Labor Statistics',
    title: 'Artificial intelligence, information technology, and employment, 2024–34',
    year: 2026,
    url: 'https://www.bls.gov/opub/ted/2026/artificial-intelligence-information-technology-and-employment-2024-34.htm',
    checked: '2026-12-17',
  },
  {
    id: 'nace-2026',
    publisher: 'National Association of Colleges and Employers',
    title: 'Job Outlook 2026 Spring Update',
    year: 2026,
    url: 'https://naceweb.org/about-us/press/2026/the-high-impact-skills-college-students-should-showcase-on-their-resumes',
    checked: '2026-12-17',
  },
  {
    id: 'so-2025',
    publisher: 'Stack Overflow',
    title: '2025 Developer Survey: AI',
    year: 2025,
    url: 'https://survey.stackoverflow.co/2025/ai',
    checked: '2026-12-17',
  },
  {
    id: 'linkedin-2026',
    publisher: 'LinkedIn',
    title: 'Skills on the Rise 2026',
    year: 2026,
    url: 'https://news.linkedin.com/2026/Skills-on-the-rise-2026',
    checked: '2026-12-17',
  },
];

export interface Evidence {
  source: string; // Source id
  fact: string; // A short, accurate paraphrase of what the source says
}

export interface LearnLink {
  label: string;
  url: string;
}

/**
 * Cross-cutting skills that sources say are rising. `detect` lists terms that
 * count as evidence the resume already shows the skill (case-insensitive,
 * whole words).
 */
export interface FutureSkill {
  id: string;
  name: string;
  why: string;
  detect: string[];
  evidence: Evidence[];
  firstStep: string;
  learn: LearnLink[];
}

export const FUTURE_SKILLS: FutureSkill[] = [
  {
    id: 'ai-literacy',
    name: 'Working with AI tools',
    why: 'AI and big data is the fastest-growing skill employers name, and most developers already use AI tools at work. Knowing how to use them well, and when not to trust them, is becoming a baseline expectation.',
    detect: ['llm', 'llms', 'large language model', 'generative ai', 'genai', 'gen ai', 'chatgpt', 'copilot', 'github copilot', 'prompt engineering', 'prompting', 'openai api', 'anthropic api', 'claude', 'gemini', 'langchain', 'rag', 'hugging face', 'huggingface', 'ai-assisted', 'ai assisted', 'cursor'],
    evidence: [
      { source: 'wef-2025', fact: 'Employers rank AI and big data as the fastest-growing skill to 2030.' },
      { source: 'so-2025', fact: '84% of developers use or plan to use AI tools; 51% of professional developers use them daily.' },
      { source: 'linkedin-2026', fact: 'Prompt engineering, large language models and AI business strategy are named among rising skills.' },
    ],
    firstStep: 'Build one small project that calls an AI model, and write a bullet about what you checked by hand and why.',
    learn: [
      { label: 'Elements of AI (free course)', url: 'https://www.elementsofai.com/' },
      { label: 'CS50’s Introduction to AI with Python', url: 'https://cs50.harvard.edu/ai/' },
      { label: 'Learn Prompting (free guide)', url: 'https://learnprompting.org/' },
    ],
  },
  {
    id: 'verify-ai',
    name: 'Checking and debugging AI output',
    why: 'Trust in AI output is low: almost half of developers distrust its accuracy and the top frustration is answers that are "almost right". People who can test, review and fix that output stay valuable.',
    detect: ['code review', 'code reviews', 'jest', 'pytest', 'vitest', 'junit', 'cypress', 'playwright', 'fixed bugs', 'bug fixes', 'unit testing', 'unit tests', 'testing', 'debugging', 'debugged', 'test-driven', 'tdd', 'qa', 'quality assurance', 'validation', 'validated', 'evaluation', 'evals'],
    evidence: [
      { source: 'so-2025', fact: '46% of developers distrust the accuracy of AI tools; 66% say their top frustration is AI answers that are almost right, but not quite.' },
    ],
    firstStep: 'Add tests to one of your projects and mention the coverage or the bugs they caught.',
    learn: [
      { label: 'The Missing Semester of Your CS Education (MIT)', url: 'https://missing.csail.mit.edu/' },
      { label: 'Testing JavaScript (MDN guide)', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Testing' },
    ],
  },
  {
    id: 'data-literacy',
    name: 'Data and analytical thinking',
    why: 'Analytical thinking is the core skill most employers call essential, and data roles are among the fastest-growing jobs.',
    detect: ['sql', 'excel', 'pandas', 'statistics', 'statistical', 'data analysis', 'analytics', 'tableau', 'power bi', 'a/b testing', 'dashboards', 'dashboard', 'regression', 'numpy', 'r language', 'kaggle'],
    evidence: [
      { source: 'wef-2025', fact: 'About 7 in 10 companies consider analytical thinking an essential core skill in 2025.' },
      { source: 'bls-ooh', fact: 'Data scientist jobs are projected to grow 35% from 2025 to 2035.' },
    ],
    firstStep: 'Analyse a public dataset you care about and put one clear finding, with a number, on your resume.',
    learn: [
      { label: 'Kaggle Learn (free micro-courses)', url: 'https://www.kaggle.com/learn' },
      { label: 'Khan Academy Statistics', url: 'https://www.khanacademy.org/math/statistics-probability' },
    ],
  },
  {
    id: 'security',
    name: 'Security basics',
    why: 'Networks and cybersecurity is the second fastest-growing skill area, and security analyst jobs are growing far faster than average.',
    detect: ['security', 'cybersecurity', 'owasp', 'authentication', 'oauth', 'encryption', 'penetration testing', 'pentest', 'ctf', 'vulnerability', 'secure coding', 'jwt', 'network security', 'comptia security+', 'security+'],
    evidence: [
      { source: 'wef-2025', fact: 'Networks and cybersecurity is the second fastest-growing skill to 2030.' },
      { source: 'bls-ooh', fact: 'Information security analyst jobs are projected to grow 21% from 2025 to 2035.' },
    ],
    firstStep: 'Add login, input validation and the OWASP Top 10 checks to a project, or try a beginner capture-the-flag.',
    learn: [
      { label: 'OWASP Top 10', url: 'https://owasp.org/www-project-top-ten/' },
      { label: 'Cisco NetAcad: Introduction to Cybersecurity', url: 'https://www.netacad.com/courses/introduction-to-cybersecurity' },
    ],
  },
  {
    id: 'tech-literacy',
    name: 'Cloud and modern tooling',
    why: 'Technological literacy is the third fastest-growing skill. Shipping something real (deployed, versioned, automated) shows it better than any course list.',
    detect: ['aws', 'azure', 'gcp', 'google cloud', 'docker', 'kubernetes', 'ci/cd', 'github actions', 'deployed', 'vercel', 'netlify', 'firebase', 'linux', 'git', 'terraform', 'serverless'],
    evidence: [{ source: 'wef-2025', fact: 'Technological literacy is the third fastest-growing skill to 2030.' }],
    firstStep: 'Deploy one project publicly with an automated build, and link it on your resume.',
    learn: [
      { label: 'freeCodeCamp', url: 'https://www.freecodecamp.org/' },
      { label: 'GitHub Skills (free interactive courses)', url: 'https://learn.github.com/skills' },
    ],
  },
  {
    id: 'creative-thinking',
    name: 'Creative problem solving',
    why: 'Creative thinking is one of the fastest-rising skills. As AI handles routine work, people who frame problems and invent new approaches stand out. Employers also rank problem solving among the top skills they want to see on student resumes.',
    detect: ['hackathon', 'founded', 'invented', 'designed', 'prototype', 'prototyped', 'research', 'published', 'patent', 'competition', 'won', 'winner', 'side project', 'startup', 'problem solving', 'problem-solving'],
    evidence: [
      { source: 'wef-2025', fact: 'Creative thinking is among the fastest-growing skills to 2030.' },
      { source: 'nace-2026', fact: 'Employers name problem solving among the top skills they seek on college students’ resumes.' },
    ],
    firstStep: 'Join a hackathon or start a small project that solves a real problem for people you know.',
    learn: [
      { label: 'Major League Hacking events', url: 'https://mlh.io/' },
      { label: 'Stanford d.school resources', url: 'https://dschool.stanford.edu/resources' },
    ],
  },
  {
    id: 'collaboration',
    name: 'Teamwork and communication',
    why: 'Teamwork and communication top the list of what employers want on student resumes, and LinkedIn sees cross-functional collaboration and stakeholder communication rising.',
    detect: ['team', 'teamwork', 'collaborated', 'collaboration', 'cross-functional', 'presented', 'presentation', 'mentored', 'mentor', 'led', 'stakeholders', 'stakeholder', 'communication', 'workshop', 'taught', 'tutored', 'teaching assistant', 'public speaking'],
    evidence: [
      { source: 'nace-2026', fact: 'Employers most want candidates who can work in a team, solve problems and communicate effectively.' },
      { source: 'linkedin-2026', fact: 'Cross-functional collaboration and executive and stakeholder communication are named among rising skills.' },
    ],
    firstStep: 'Rewrite one bullet to show who you worked with and what you communicated, for example a demo or a write-up.',
    learn: [{ label: 'Toastmasters (find a club)', url: 'https://www.toastmasters.org/find-a-club' }],
  },
  {
    id: 'adaptability',
    name: 'Learning fast and adapting',
    why: 'Employers expect 39% of key skills to change by 2030. Curiosity, lifelong learning, resilience and flexibility are all on the fastest-growing list, so show that you pick things up quickly.',
    detect: ['self-taught', 'self taught', 'certification', 'certified', 'certificate', 'coursera', 'edx', 'udemy', 'learned', 'picked up', 'bootcamp', 'open source', 'open-source', 'contributor', 'contributed'],
    evidence: [
      { source: 'wef-2025', fact: 'Employers expect 39% of workers’ key skills to change by 2030.' },
      { source: 'wef-2025', fact: 'Curiosity and lifelong learning, and resilience, flexibility and agility are among the fastest-growing skills.' },
    ],
    firstStep: 'Make one open source contribution or finish a short certificate, and say what you learned in a bullet.',
    learn: [
      { label: 'Good First Issue (find beginner issues)', url: 'https://goodfirstissue.dev/' },
      { label: 'First Contributions guide', url: 'https://github.com/firstcontributions/first-contributions' },
    ],
  },
];

/**
 * Role families with an outlook from BLS and the skills that matter most for
 * the next few years. Detected from the job title and description.
 */
export interface RoleOutlook {
  id: string;
  name: string;
  /** Lowercase phrases that identify this role in a job post title or text. */
  match: string[];
  growth: { percent: number; period: string; source: string; label: string } | null;
  medianPay: { usd: number; year: string; source: string } | null;
  /** Short, sourced note on how AI changes the role. */
  aiNote: Evidence;
  /** Future skills (ids from FUTURE_SKILLS) that matter most for this role. */
  priorities: string[];
  /** Concrete, role-specific skills to add next, using skills-dictionary names where possible. */
  nextSkills: string[];
}

export const ROLE_OUTLOOKS: RoleOutlook[] = [
  {
    id: 'ml',
    name: 'Machine learning and AI',
    match: ['machine learning', 'ml engineer', 'ai engineer', 'applied scientist', 'deep learning', 'llm', 'mlops', 'nlp engineer', 'computer vision'],
    growth: { percent: 35, period: '2025–35', source: 'bls-ooh', label: 'Data scientists' },
    medianPay: { usd: 120230, year: 'May 2025', source: 'bls-ooh' },
    aiNote: { source: 'wef-2025', fact: 'AI and machine learning specialists are among the fastest-growing jobs by percentage.' },
    priorities: ['ai-literacy', 'verify-ai', 'data-literacy', 'tech-literacy'],
    nextSkills: ['LLMs', 'RAG', 'MLOps', 'PyTorch', 'Statistics', 'Docker'],
  },
  {
    id: 'data',
    name: 'Data and analytics',
    match: ['data scientist', 'data analyst', 'business analyst', 'analytics', 'business intelligence', 'bi analyst', 'data engineer', 'operations research', 'quantitative'],
    growth: { percent: 35, period: '2025–35', source: 'bls-ooh', label: 'Data scientists' },
    medianPay: { usd: 120230, year: 'May 2025', source: 'bls-ooh' },
    aiNote: { source: 'wef-2025', fact: 'Big data specialists are among the fastest-growing jobs by percentage.' },
    priorities: ['data-literacy', 'ai-literacy', 'verify-ai', 'collaboration'],
    nextSkills: ['SQL', 'Python', 'Statistics', 'Data Visualization', 'dbt', 'LLMs'],
  },
  {
    id: 'security',
    name: 'Cybersecurity',
    match: ['security', 'cyber', 'soc analyst', 'penetration', 'infosec', 'threat'],
    growth: { percent: 21, period: '2025–35', source: 'bls-ooh', label: 'Information security analysts' },
    medianPay: { usd: 129180, year: 'May 2025', source: 'bls-ooh' },
    aiNote: { source: 'wef-2025', fact: 'Networks and cybersecurity is the second fastest-growing skill to 2030.' },
    priorities: ['security', 'tech-literacy', 'ai-literacy', 'adaptability'],
    nextSkills: ['Security', 'Linux', 'AWS', 'Monitoring', 'Python', 'Bash'],
  },
  {
    id: 'software',
    name: 'Software engineering',
    match: ['software engineer', 'software developer', 'backend', 'back-end', 'frontend', 'front-end', 'full stack', 'full-stack', 'web developer', 'mobile developer', 'ios developer', 'android developer', 'developer', 'engineer', 'sde', 'programmer'],
    growth: { percent: 10, period: '2025–35', source: 'bls-ooh', label: 'Software developers' },
    medianPay: { usd: 135980, year: 'May 2025', source: 'bls-ooh' },
    aiNote: { source: 'bls-ai-2026', fact: 'BLS expects AI adoption to fuel strong job growth in computer occupations, with software developers adding the most jobs among them.' },
    priorities: ['ai-literacy', 'verify-ai', 'tech-literacy', 'security'],
    nextSkills: ['TypeScript', 'Unit Testing', 'CI/CD', 'Docker', 'System Design', 'LLMs'],
  },
  {
    id: 'design',
    name: 'Product and UX design',
    match: ['designer', 'ux', 'ui', 'product design', 'interaction design', 'user research'],
    growth: { percent: 6, period: '2025–35', source: 'bls-ooh', label: 'Web and digital interface designers' },
    medianPay: { usd: 104000, year: 'May 2025', source: 'bls-ooh' },
    aiNote: { source: 'wef-2025', fact: 'Creative thinking is among the fastest-growing skills as routine work is automated.' },
    priorities: ['creative-thinking', 'ai-literacy', 'collaboration', 'data-literacy'],
    nextSkills: ['Figma', 'UX Research', 'Prototyping', 'Accessibility', 'Design Systems', 'HTML'],
  },
  {
    id: 'business',
    name: 'Business, marketing and operations',
    match: ['marketing', 'market research', 'product manager', 'operations', 'consultant', 'sales', 'growth', 'project manager', 'coordinator'],
    growth: { percent: 7, period: '2025–35', source: 'bls-ooh', label: 'Market research analysts' },
    medianPay: { usd: 78760, year: 'May 2025', source: 'bls-ooh' },
    aiNote: { source: 'linkedin-2026', fact: 'AI business strategy, go-to-market strategy and stakeholder communication are named among rising skills.' },
    priorities: ['data-literacy', 'ai-literacy', 'collaboration', 'creative-thinking'],
    nextSkills: ['Excel', 'SQL', 'Data Visualization', 'Stakeholder Management', 'LLMs', 'SEO'],
  },
  {
    id: 'support',
    name: 'Customer support and administration',
    match: ['customer service', 'customer support', 'support specialist', 'help desk', 'administrative', 'data entry', 'receptionist', 'clerk'],
    growth: null,
    medianPay: null,
    aiNote: { source: 'bls-ai-2026', fact: 'BLS projects customer service representative jobs to decline 5.5% from 2024 to 2034 as AI raises productivity in some office roles.' },
    priorities: ['ai-literacy', 'data-literacy', 'tech-literacy', 'adaptability'],
    nextSkills: ['Excel', 'SQL', 'LLMs', 'Communication', 'Problem Solving'],
  },
];

/** Facts shown in the student section. */
export const STUDENT_FACTS: Evidence[] = [
  { source: 'nace-2026', fact: 'When two candidates are equally qualified, employers overwhelmingly choose the one with internship experience.' },
  { source: 'nace-2026', fact: 'Recruiting is increasingly based on skills that carry over to the workplace rather than GPA and major alone.' },
  { source: 'wef-2025', fact: 'About 170 million new jobs are expected this decade and 92 million displaced, a net gain of 78 million.' },
];

export const sourceById = (id: string) => SOURCES.find((s) => s.id === id);
