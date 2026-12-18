/**
 * The skills dictionary.
 *
 * Each entry has a canonical display name, a category, and a list of aliases
 * that should count as the same skill. Aliases are matched as whole words,
 * case-insensitively, after text normalisation (see text.ts).
 *
 * Adding skills here is one of the easiest ways to contribute. Keep entries
 * alphabetical inside each category and prefer the spelling most job posts use.
 */

export type SkillCategory =
  | 'language'
  | 'frontend'
  | 'backend'
  | 'data'
  | 'ml'
  | 'cloud'
  | 'devops'
  | 'database'
  | 'mobile'
  | 'design'
  | 'testing'
  | 'practice'
  | 'soft';

export interface SkillDef {
  name: string;
  category: SkillCategory;
  aliases?: string[];
  /**
   * Match the canonical name with its exact casing only. Use this for names
   * that are also everyday English words ("Go", "R", "Excel", "Swift").
   * Aliases are still matched case-insensitively.
   */
  caseSensitive?: boolean;
}

export const SKILLS: SkillDef[] = [
  // Languages
  { name: 'C', category: 'language', aliases: ['c language', 'ansi c'], caseSensitive: true },
  { name: 'C++', category: 'language', aliases: ['cpp', 'c plus plus'] },
  { name: 'C#', category: 'language', aliases: ['c sharp', 'csharp'] },
  { name: 'Go', category: 'language', aliases: ['golang'], caseSensitive: true },
  { name: 'Java', category: 'language' },
  { name: 'JavaScript', category: 'language', aliases: ['js', 'ecmascript', 'es6'] },
  { name: 'Kotlin', category: 'language' },
  { name: 'MATLAB', category: 'language' },
  { name: 'PHP', category: 'language' },
  { name: 'Python', category: 'language', aliases: ['python3'] },
  { name: 'R', category: 'language', aliases: ['r language', 'rstudio'], caseSensitive: true },
  { name: 'Ruby', category: 'language' },
  { name: 'Rust', category: 'language', caseSensitive: true },
  { name: 'Scala', category: 'language' },
  { name: 'SQL', category: 'language', aliases: ['t-sql', 'pl/sql', 'plsql', 'tsql'] },
  { name: 'Swift', category: 'language', aliases: ['swiftui'], caseSensitive: true },
  { name: 'TypeScript', category: 'language', aliases: ['ts'] },
  { name: 'Bash', category: 'language', aliases: ['shell scripting', 'bash scripting', 'zsh'] },

  // Frontend
  { name: 'Angular', category: 'frontend', aliases: ['angularjs'] },
  { name: 'CSS', category: 'frontend', aliases: ['css3', 'scss', 'sass'] },
  { name: 'HTML', category: 'frontend', aliases: ['html5'] },
  { name: 'Next.js', category: 'frontend', aliases: ['nextjs', 'next js'] },
  { name: 'React', category: 'frontend', aliases: ['react.js', 'reactjs', 'react js'] },
  { name: 'Redux', category: 'frontend', aliases: ['redux toolkit'] },
  { name: 'Svelte', category: 'frontend', aliases: ['sveltekit'] },
  { name: 'Tailwind CSS', category: 'frontend', aliases: ['tailwind', 'tailwindcss'] },
  { name: 'Vue', category: 'frontend', aliases: ['vue.js', 'vuejs', 'nuxt'] },
  { name: 'Webpack', category: 'frontend', aliases: ['vite', 'bundlers'] },
  { name: 'Accessibility', category: 'frontend', aliases: ['a11y', 'wcag'] },

  // Backend
  { name: '.NET', category: 'backend', aliases: ['dotnet', 'asp.net', 'asp.net core', '.net core'] },
  { name: 'Django', category: 'backend' },
  { name: 'Express', category: 'backend', aliases: ['express.js', 'expressjs'], caseSensitive: true },
  { name: 'FastAPI', category: 'backend' },
  { name: 'Flask', category: 'backend' },
  { name: 'GraphQL', category: 'backend' },
  { name: 'Node.js', category: 'backend', aliases: ['node', 'nodejs', 'node js'] },
  { name: 'REST APIs', category: 'backend', aliases: ['restful', 'rest api', 'restful apis', 'rest apis'] },
  { name: 'Spring Boot', category: 'backend', aliases: ['springboot', 'spring framework'] },
  { name: 'Microservices', category: 'backend', aliases: ['microservice', 'service oriented architecture', 'soa'] },
  { name: 'gRPC', category: 'backend' },
  { name: 'Kafka', category: 'backend', aliases: ['apache kafka'] },
  { name: 'RabbitMQ', category: 'backend' },

  // Databases
  { name: 'MongoDB', category: 'database', aliases: ['mongo'] },
  { name: 'MySQL', category: 'database' },
  { name: 'PostgreSQL', category: 'database', aliases: ['postgres', 'psql'] },
  { name: 'Redis', category: 'database' },
  { name: 'DynamoDB', category: 'database' },
  { name: 'Elasticsearch', category: 'database', aliases: ['elastic search', 'opensearch'] },
  { name: 'Firebase', category: 'database', aliases: ['firestore'] },
  { name: 'NoSQL', category: 'database' },

  // Data
  { name: 'Excel', category: 'data', caseSensitive: true, aliases: ['microsoft excel', 'ms excel', 'spreadsheets', 'vlookup', 'pivot tables'] },
  { name: 'Pandas', category: 'data' },
  { name: 'NumPy', category: 'data' },
  { name: 'Power BI', category: 'data', aliases: ['powerbi'] },
  { name: 'Tableau', category: 'data' },
  { name: 'Apache Spark', category: 'data', aliases: ['pyspark', 'spark sql'] },
  { name: 'Airflow', category: 'data', aliases: ['apache airflow'] },
  { name: 'dbt', category: 'data' },
  { name: 'ETL', category: 'data', aliases: ['elt', 'data pipelines', 'data pipeline'] },
  { name: 'Data Visualization', category: 'data', aliases: ['data visualisation', 'dashboards', 'dashboarding'] },
  { name: 'Statistics', category: 'data', aliases: ['statistical analysis', 'hypothesis testing', 'a/b testing', 'ab testing'] },
  { name: 'Snowflake', category: 'data' },
  { name: 'BigQuery', category: 'data' },

  // ML / AI
  { name: 'Machine Learning', category: 'ml', aliases: ['ml'] },
  { name: 'Deep Learning', category: 'ml', aliases: ['neural networks'] },
  { name: 'PyTorch', category: 'ml', aliases: ['torch'] },
  { name: 'TensorFlow', category: 'ml', aliases: ['keras'] },
  { name: 'scikit-learn', category: 'ml', aliases: ['sklearn', 'scikit learn'] },
  { name: 'NLP', category: 'ml', aliases: ['natural language processing'] },
  { name: 'Computer Vision', category: 'ml', aliases: ['opencv'] },
  { name: 'LLMs', category: 'ml', aliases: ['llm', 'large language models', 'generative ai', 'genai', 'gen ai'] },
  { name: 'RAG', category: 'ml', aliases: ['retrieval augmented generation', 'vector databases', 'vector database'] },
  { name: 'MLOps', category: 'ml', aliases: ['ml ops', 'mlflow'] },

  // Cloud
  { name: 'AWS', category: 'cloud', aliases: ['amazon web services', 'ec2', 's3', 'lambda'] },
  { name: 'Azure', category: 'cloud', aliases: ['microsoft azure'] },
  { name: 'GCP', category: 'cloud', aliases: ['google cloud', 'google cloud platform'] },
  { name: 'Serverless', category: 'cloud' },

  // DevOps
  { name: 'CI/CD', category: 'devops', aliases: ['ci cd', 'continuous integration', 'continuous delivery', 'continuous deployment', 'github actions', 'jenkins', 'gitlab ci'] },
  { name: 'Docker', category: 'devops', aliases: ['containerization', 'docker compose'] },
  { name: 'Git', category: 'devops', aliases: ['github', 'gitlab', 'version control'] },
  { name: 'Kubernetes', category: 'devops', aliases: ['k8s', 'eks', 'gke', 'aks'] },
  { name: 'Linux', category: 'devops', aliases: ['unix', 'ubuntu'] },
  { name: 'Terraform', category: 'devops', aliases: ['infrastructure as code', 'iac'] },
  { name: 'Monitoring', category: 'devops', aliases: ['observability', 'prometheus', 'grafana', 'datadog'] },

  // Mobile
  { name: 'Android', category: 'mobile' },
  { name: 'iOS', category: 'mobile' },
  { name: 'React Native', category: 'mobile' },
  { name: 'Flutter', category: 'mobile', aliases: ['dart'] },

  // Design
  { name: 'Figma', category: 'design' },
  { name: 'UI Design', category: 'design', aliases: ['ui', 'user interface design', 'visual design'] },
  { name: 'UX Research', category: 'design', aliases: ['ux', 'user research', 'usability testing', 'user experience'] },
  { name: 'Prototyping', category: 'design', aliases: ['wireframing', 'wireframes', 'prototypes'] },
  { name: 'Design Systems', category: 'design', aliases: ['design system', 'component library'] },
  { name: 'Adobe Creative Suite', category: 'design', aliases: ['photoshop', 'illustrator', 'adobe xd'] },

  // Testing
  { name: 'Unit Testing', category: 'testing', aliases: ['unit tests', 'jest', 'vitest', 'pytest', 'junit', 'mocha'] },
  { name: 'End-to-end Testing', category: 'testing', aliases: ['e2e', 'cypress', 'playwright', 'selenium'] },
  { name: 'TDD', category: 'testing', aliases: ['test driven development', 'test-driven development'] },

  // Practices
  { name: 'Agile', category: 'practice', aliases: ['scrum', 'kanban', 'sprint planning'] },
  { name: 'Data Structures & Algorithms', category: 'practice', aliases: ['data structures', 'algorithms', 'dsa'] },
  { name: 'System Design', category: 'practice', aliases: ['distributed systems', 'scalability', 'software architecture'] },
  { name: 'OOP', category: 'practice', aliases: ['object oriented programming', 'object-oriented programming', 'object oriented design'] },
  { name: 'Security', category: 'practice', aliases: ['cybersecurity', 'owasp', 'authentication', 'oauth'] },
  { name: 'Code Review', category: 'practice', aliases: ['code reviews'] },
  { name: 'Product Management', category: 'practice', aliases: ['roadmap', 'roadmapping', 'product roadmap', 'prds'] },
  { name: 'SEO', category: 'practice', aliases: ['search engine optimization'] },

  // Soft skills
  { name: 'Communication', category: 'soft', aliases: ['communication skills', 'written communication', 'verbal communication'] },
  { name: 'Collaboration', category: 'soft', aliases: ['teamwork', 'cross-functional', 'cross functional', 'team player'] },
  { name: 'Leadership', category: 'soft', aliases: ['mentoring', 'mentorship', 'led a team'] },
  { name: 'Problem Solving', category: 'soft', aliases: ['problem-solving', 'analytical skills', 'critical thinking'] },
  { name: 'Stakeholder Management', category: 'soft', aliases: ['stakeholders', 'stakeholder communication'] },
  { name: 'Time Management', category: 'soft', aliases: ['prioritization', 'prioritisation'] },
];
