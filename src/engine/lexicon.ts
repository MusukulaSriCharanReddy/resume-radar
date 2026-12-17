/** Word lists the analyzer uses to judge writing quality. Contributions welcome. */

/** Strong verbs that make a bullet point sound like an achievement. */
export const ACTION_VERBS = new Set(
  `accelerated achieved acquired adapted administered advised analyzed analysed architected arranged assembled assessed automated
  boosted built calculated captured championed coached collaborated compiled completed composed computed conceived conducted
  configured consolidated constructed consulted contributed converted coordinated created cut debugged decreased defined delivered
  deployed designed developed devised diagnosed directed discovered doubled drove earned eliminated enabled engineered enhanced
  established evaluated executed expanded expedited experimented facilitated forecasted formulated founded generated grew guided
  halved headed identified implemented improved increased influenced initiated innovated inspected installed instituted integrated
  interviewed introduced invented investigated launched led leveraged lowered maintained managed mapped maximized measured mentored
  migrated minimized modeled modelled modernized monitored motivated negotiated optimized orchestrated organized organised overhauled
  owned partnered persuaded piloted pioneered planned presented prioritized processed produced programmed promoted proposed
  prototyped published quantified raised ran rebuilt redesigned reduced refactored refined reorganized replaced researched resolved
  restructured revamped saved scaled scheduled secured shipped simplified solved spearheaded standardized streamlined strengthened
  structured supervised surveyed synthesized taught tested trained transformed translated tripled troubleshot tuned unified upgraded
  validated visualized won wrote graded tutored hosted authored crafted curated drafted edited onboarded audited
  benchmarked containerized documented localized mentored modeled ported prepared recruited reviewed sourced`
    .split(/\s+/)
    .filter(Boolean),
);

/** Openers that hide what you actually did. Each maps to a stronger suggestion. */
export const WEAK_OPENERS: Array<{ pattern: RegExp; label: string; try: string[] }> = [
  { pattern: /^(was |am |been )?responsible for\b/i, label: 'Responsible for', try: ['Led', 'Owned', 'Managed'] },
  { pattern: /^(i )?worked on\b/i, label: 'Worked on', try: ['Built', 'Developed', 'Shipped'] },
  { pattern: /^(i )?worked with\b/i, label: 'Worked with', try: ['Collaborated with', 'Partnered with'] },
  { pattern: /^(i )?helped( to)?\b/i, label: 'Helped', try: ['Supported', 'Enabled', 'Contributed to'] },
  { pattern: /^(i )?assisted( with| in)?\b/i, label: 'Assisted', try: ['Supported', 'Co-led', 'Contributed to'] },
  { pattern: /^(i )?participated in\b/i, label: 'Participated in', try: ['Contributed to', 'Drove', 'Delivered'] },
  { pattern: /^(i )?was involved in\b/i, label: 'Was involved in', try: ['Drove', 'Delivered', 'Contributed to'] },
  { pattern: /^duties included\b/i, label: 'Duties included', try: ['Managed', 'Handled', 'Ran'] },
  { pattern: /^tasked with\b/i, label: 'Tasked with', try: ['Delivered', 'Executed', 'Completed'] },
  { pattern: /^(i )?did\b/i, label: 'Did', try: ['Executed', 'Completed', 'Performed'] },
  { pattern: /^(i )?made\b/i, label: 'Made', try: ['Created', 'Designed', 'Built'] },
  { pattern: /^(i )?used\b/i, label: 'Used', try: ['Applied', 'Leveraged', 'Implemented'] },
  { pattern: /^(i )?handled\b/i, label: 'Handled', try: ['Managed', 'Resolved', 'Ran'] },
];

/** Overused words recruiters skim past. */
export const BUZZWORDS = [
  'hardworking',
  'hard-working',
  'hard worker',
  'team player',
  'go-getter',
  'self-starter',
  'self starter',
  'detail-oriented',
  'detail oriented',
  'results-driven',
  'results driven',
  'synergy',
  'think outside the box',
  'dynamic',
  'passionate',
  'motivated individual',
  'best of breed',
  'go-to person',
  'proactive',
  'rockstar',
  'ninja',
  'guru',
];

export type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'publications'
  | 'achievements'
  | 'leadership';

export const SECTION_HEADERS: Record<SectionKey, RegExp> = {
  summary: /^(professional\s+)?(summary|profile|objective|about( me)?|career objective)\b/i,
  experience: /^(work\s+|professional\s+|relevant\s+)?(experience|employment( history)?|work history|internships?)\b/i,
  education: /^(education|academic (background|qualifications)|academics)\b/i,
  skills: /^((technical|core|key)\s+)?(skills|technologies|tech stack|tools( (and|&) technologies)?|competencies)\b/i,
  projects: /^((academic|personal|selected|key)\s+)?projects\b/i,
  certifications: /^(?:(?:professional\s+)?(?:certifications?|licen[cs]es?)(?:\s*(?:&|and|\/)\s*(?:certifications?|licen[cs]es?))?|courses|coursework)$/i,
  publications: /^(?:(?:selected\s+)?publications?|research(?:\s*(?:&|and|\/)\s*publications?)?)$/i,
  achievements: /^(achievements|awards|honors|honours|accomplishments)\b/i,
  leadership: /^(leadership|activities|extracurricular|volunteer(ing)?|positions of responsibility)\b/i,
};
