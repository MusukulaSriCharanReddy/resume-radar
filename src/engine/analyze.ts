import { SKILLS, type SkillDef } from './skills.ts';
import { ACTION_VERBS, BUZZWORDS, SECTION_HEADERS, WEAK_OPENERS, type SectionKey } from './lexicon.ts';
import { JD_NOISE, STOPWORDS, cleanText, countTerm, stem, wordCount, words } from './text.ts';
import type {
  AnalysisResult,
  AreaScore,
  BulletReview,
  Importance,
  KeywordHit,
  SkillHit,
  Suggestion,
} from './types.ts';

const BULLET_MARK = /^\s*(?:[•●▪■‣◦·○◆►✓➢➤*\-]|\d{1,2}[.)])\s+/;

/* ------------------------------------------------------------------ */
/* Job description parsing                                             */
/* ------------------------------------------------------------------ */

const PREFERRED_HEADER = /(nice[\s-]to[\s-]have|preferred|bonus|good[\s-]to[\s-]have|desirable|optional|pluses|extra credit)/i;
const REQUIRED_HEADER = /(requirement|qualification|must[\s-]have|what you('|’)?ll (need|bring)|who you are|responsibilit|what you('|’)?ll do|about the role|skills)/i;
const PREFERRED_INLINE = /(nice[\s-]to[\s-]have|is a (big )?plus|\ba plus\b|bonus|preferred|good[\s-]to[\s-]have|desirable|ideally)/i;

interface JdLine {
  text: string;
  importance: Importance;
}

function looksLikeHeader(line: string): boolean {
  const t = line.trim();
  if (!t || /^[-•*●▪‣◦·]/.test(t)) return false;
  if (/:$/.test(t) && t.split(/\s+/).length <= 8) return true;
  return t.split(/\s+/).length <= 5 && !/[.,;]$/.test(t) && /^[A-Z]/.test(t);
}

export function splitJobDescription(jd: string): JdLine[] {
  const out: JdLine[] = [];
  let mode: Importance = 'required';
  for (const raw of cleanText(jd).split('\n')) {
    const text = raw.trim();
    if (!text) continue;
    if (looksLikeHeader(text)) {
      if (PREFERRED_HEADER.test(text)) mode = 'preferred';
      else if (REQUIRED_HEADER.test(text)) mode = 'required';
    }
    out.push({ text, importance: PREFERRED_INLINE.test(text) ? 'preferred' : mode });
  }
  return out;
}

function variantsOf(skill: SkillDef): Array<{ term: string; caseSensitive: boolean }> {
  return [
    { term: skill.name, caseSensitive: !!skill.caseSensitive },
    ...(skill.aliases ?? []).map((a) => ({ term: a, caseSensitive: false })),
  ];
}

function countSkill(text: string, skill: SkillDef): number {
  let n = 0;
  for (const v of variantsOf(skill)) n += countTerm(text, v.term, v.caseSensitive);
  return n;
}

/** Find every dictionary skill the job description mentions. */
export function extractSkills(jd: string): Array<Omit<SkillHit, 'resumeCount'>> {
  const lines = splitJobDescription(jd);
  const hits: Array<Omit<SkillHit, 'resumeCount'>> = [];
  for (const skill of SKILLS) {
    let jdCount = 0;
    let importance: Importance | null = null;
    for (const line of lines) {
      const c = countSkill(line.text, skill);
      if (c > 0) {
        jdCount += c;
        if (importance !== 'required') importance = line.importance;
      }
    }
    if (jdCount > 0 && importance) {
      hits.push({ name: skill.name, category: skill.category, importance, jdCount });
    }
  }
  return hits;
}

/** Words that are covered by a detected skill, so keywords do not repeat them. */
function skillWordSet(skills: Array<{ name: string }>): Set<string> {
  const set = new Set<string>();
  for (const hit of skills) {
    const def = SKILLS.find((s) => s.name === hit.name);
    if (!def) continue;
    for (const v of variantsOf(def)) for (const w of words(v.term)) set.add(stem(w));
  }
  return set;
}

/**
 * Pick the most important non-skill terms in the job description: domain words
 * like "payments", "onboarding" or "forecasting" that a recruiter would scan for.
 */
export function extractKeywords(jd: string, skillNames: Array<{ name: string }>, limit = 12): Array<{ term: string; jdCount: number }> {
  const skip = skillWordSet(skillNames);
  const lines = cleanText(jd)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const [titleLine = '', ...rest] = lines;

  // The company name usually follows a dash or "at" in the first line.
  const [, companyPart = ''] = titleLine.split(/\s+(?:-|\||@|at)\s+/);
  for (const w of words(companyPart)) skip.add(stem(w));
  const title = titleLine.replace(companyPart, '');

  // Prefer bullet points: intros are full of marketing copy, bullets hold the job.
  const bulletLines = rest.filter((l) => BULLET_MARK.test(l));
  const body = bulletLines.length >= 4 ? bulletLines : rest;
  const tokens = words([title, ...body].join('\n'));
  const counts = new Map<string, { count: number; first: number; forms: Map<string, number> }>();

  const usable = (w: string) =>
    w.length >= 3 &&
    !/\d/.test(w) &&
    !STOPWORDS.has(w) &&
    !JD_NOISE.has(w) &&
    !skip.has(stem(w)) &&
    /^[a-z][a-z\-]*[a-z]$/.test(w);

  tokens.forEach((w, i) => {
    if (!usable(w)) return;
    const key = stem(w);
    if (JD_NOISE.has(key)) return;
    const entry = counts.get(key) ?? { count: 0, first: i, forms: new Map() };
    entry.count += 1;
    entry.forms.set(w, (entry.forms.get(w) ?? 0) + 1);
    counts.set(key, entry);
  });

  // Two-word phrases that repeat ("customer experience", "data quality").
  const bigrams = new Map<string, { count: number; first: number }>();
  for (let i = 0; i < tokens.length - 1; i++) {
    const a = tokens[i];
    const b = tokens[i + 1];
    if (!usable(a) || !usable(b)) continue;
    const key = `${a} ${b}`;
    const e = bigrams.get(key) ?? { count: 0, first: i };
    e.count += 1;
    bigrams.set(key, e);
  }

  const ranked: Array<{ term: string; jdCount: number; first: number; weight: number }> = [];
  for (const [phrase, e] of bigrams) {
    if (e.count >= 2) ranked.push({ term: phrase, jdCount: e.count, first: e.first, weight: e.count * 1.6 });
  }
  const inBigram = new Set(ranked.flatMap((r) => r.term.split(' ').map(stem)));
  for (const [key, e] of counts) {
    if (inBigram.has(key) && e.count <= 2) continue;
    const form = [...e.forms.entries()].sort((x, y) => y[1] - x[1])[0][0];
    ranked.push({ term: form, jdCount: e.count, first: e.first, weight: e.count });
  }

  return ranked
    .sort((x, y) => y.weight - x.weight || x.first - y.first)
    .slice(0, limit)
    .map(({ term, jdCount }) => ({ term, jdCount }));
}

/** "3+ years of experience" → 3. Returns null when no requirement is stated. */
export function requiredYears(jd: string): number | null {
  const re = /(\d{1,2})\s*\+?\s*(?:-|to)?\s*(?:\d{1,2}\s*)?\+?\s*(?:years?|yrs)\b[^.\n]{0,60}?(experience|exp\b|working|professional|industry|building|developing)/gi;
  const found: number[] = [];
  const text = cleanText(jd);
  for (const m of text.matchAll(re)) {
    const n = Number(m[1]);
    if (n > 0 && n < 30) found.push(n);
  }
  // "5+ years" on its own is still a clear requirement.
  for (const m of text.matchAll(/\b(\d{1,2})\s*\+\s*(?:years?|yrs)\b/gi)) {
    const n = Number(m[1]);
    if (n > 0 && n < 30) found.push(n);
  }
  return found.length ? Math.min(...found) : null;
}

/* ------------------------------------------------------------------ */
/* Resume parsing                                                      */
/* ------------------------------------------------------------------ */

interface ResumeLine {
  text: string;
  section: SectionKey | null;
  bullet: boolean;
}

function headerFor(line: string): SectionKey | null {
  const t = line.trim().replace(/[:\-–|]+$/, '').trim();
  if (!t || t.split(/\s+/).length > 5) return null;
  for (const [key, re] of Object.entries(SECTION_HEADERS) as Array<[SectionKey, RegExp]>) {
    if (re.test(t)) return key;
  }
  return null;
}

export function parseResume(resume: string): { lines: ResumeLine[]; sections: SectionKey[] } {
  const lines: ResumeLine[] = [];
  const sections: SectionKey[] = [];
  let current: SectionKey | null = null;
  for (const raw of cleanText(resume).split('\n')) {
    const text = raw.trim();
    if (!text) continue;
    const h = headerFor(text);
    if (h) {
      current = h;
      if (!sections.includes(h)) sections.push(h);
      continue;
    }
    const bullet = BULLET_MARK.test(text);
    const body = text.replace(BULLET_MARK, '').trim();
    const prev = lines[lines.length - 1];
    // PDF extraction often wraps a bullet onto the next line. Glue it back on.
    if (!bullet && prev?.bullet && /^[a-z(&,]/.test(body)) {
      prev.text = `${prev.text} ${body}`;
      continue;
    }
    lines.push({ text: body, section: current, bullet });
  }
  return { lines, sections };
}

function pickBullets(lines: ResumeLine[]): string[] {
  const marked = lines.filter((l) => l.bullet && wordCount(l.text) >= 4).map((l) => l.text);
  if (marked.length >= 3) return marked;
  // No bullet glyphs survived (common with PDFs). Use sentence-like lines from
  // the experience, projects and leadership sections instead.
  return lines
    .filter(
      (l) =>
        (l.section === 'experience' || l.section === 'projects' || l.section === 'leadership') &&
        wordCount(l.text) >= 6 &&
        !/^\S+@\S+$/.test(l.text),
    )
    .map((l) => l.text);
}

const MONTHS = 'jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec';
const RANGE_RE = new RegExp(
  `(?:(${MONTHS})[a-z]*\\.?\\s+)?((?:19|20)\\d{2})\\s*(?:-|to|until)\\s*(?:(?:(${MONTHS})[a-z]*\\.?\\s+)?((?:19|20)\\d{2})|(present|current|now|today|ongoing))`,
  'gi',
);

function monthIndex(m: string | undefined): number {
  if (!m) return 0;
  return ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(m.slice(0, 3).toLowerCase());
}

/** Rough years of work experience from date ranges outside the education section. */
export function estimateYears(lines: ResumeLine[], now = new Date()): number {
  let months = 0;
  const text = lines
    .filter((l) => l.section !== 'education' && l.section !== 'certifications')
    .map((l) => l.text)
    .join('\n');
  for (const m of text.matchAll(RANGE_RE)) {
    const startY = Number(m[2]);
    const startM = Math.max(0, monthIndex(m[1]));
    const endY = m[5] ? now.getFullYear() : Number(m[4]);
    const endM = m[5] ? now.getMonth() : m[3] ? monthIndex(m[3]) : 11;
    const span = (endY - startY) * 12 + (endM - startM);
    if (span > 0 && span < 12 * 40) months += span;
  }
  return Math.round((months / 12) * 10) / 10;
}

/* ------------------------------------------------------------------ */
/* Bullet review                                                       */
/* ------------------------------------------------------------------ */

const NUMBER_RE = /(\d|%|\$|€|£|₹|\b(one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|million|billion|dozen|double|doubled|tripled|halved)\b)/i;

const IRREGULAR: Record<string, string> = {
  studying: 'studied', building: 'built', writing: 'wrote', running: 'ran', leading: 'led', making: 'made', teaching: 'taught',
  getting: 'got', setting: 'set', bringing: 'brought', thinking: 'thought', doing: 'did', giving: 'gave',
  taking: 'took', finding: 'found', selling: 'sold', speaking: 'spoke', planning: 'planned', shipping: 'shipped',
  mapping: 'mapped', debugging: 'debugged', cutting: 'cut',
};

/** "updating" → "Updated". Small rules plus a table of irregular verbs. */
export function pastTense(gerund: string): string {
  const g = gerund.toLowerCase();
  let out = IRREGULAR[g];
  if (!out) {
    // The -ing form already drops a final "e" and doubles consonants, so
    // "updat-ing" → "updat-ed" and "plann-ing" → "plann-ed" just work.
    const base = g.slice(0, -3);
    if (/[^aeiou]y$/.test(base)) out = `${base.slice(0, -1)}ied`;
    else if (/ee$/.test(base)) out = `${base}d`;
    else out = `${base}ed`;
  }
  return out.charAt(0).toUpperCase() + out.slice(1);
}

export function reviewBullet(text: string): BulletReview {
  const clean = text.replace(/^[^A-Za-z]+/, '');
  const first = clean.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, '') ?? '';
  const weak = WEAK_OPENERS.find((w) => w.pattern.test(clean));
  const quantified = NUMBER_RE.test(text);
  const strongVerb = ACTION_VERBS.has(first);
  const tooLong = wordCount(text) > 35;

  let rewrite: string | undefined;
  if (weak) {
    const rest = clean.replace(weak.pattern, '').trim();
    const [next = '', ...tail] = rest.split(/\s+/);
    rewrite = /^[a-z]{3,}ing$/i.test(next)
      ? [pastTense(next), ...tail].join(' ')
      : `${weak.try[0]} ${rest}`;
    rewrite = rewrite.replace(/\s+/g, ' ').replace(/[.;]$/, '');
    if (!quantified) rewrite += ', [result: how many / how much / how fast]';
  } else if (!quantified) {
    rewrite = `${clean.replace(/[.;]$/, '')}, [result: how many / how much / how fast]`;
  }

  return { text, quantified, strongVerb, weakOpener: weak?.label, tooLong, rewrite };
}

/* ------------------------------------------------------------------ */
/* Scoring                                                             */
/* ------------------------------------------------------------------ */

const TECH_CATEGORIES = new Set(['language', 'frontend', 'backend', 'data', 'ml', 'cloud', 'devops', 'database', 'mobile', 'testing']);

function verdictFor(score: number): AnalysisResult['verdict'] {
  if (score >= 80) return 'Strong match';
  if (score >= 65) return 'Good match';
  if (score >= 45) return 'Fair match';
  return 'Needs work';
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const list = (items: string[], max = 6) =>
  items.length <= max ? items : [...items.slice(0, max), `+${items.length - max} more`];

export interface AnalyzeOptions {
  /** Pin "today" for date math. Useful in tests. */
  now?: Date;
  /** Force student mode on or off. Left out, it is detected from the resume. */
  student?: boolean;
}

/* ------------------------------------------------------------------ */
/* Student detection                                                   */
/* ------------------------------------------------------------------ */

export interface StudentSignals {
  isStudent: boolean;
  /** Why we think so, in plain words. */
  signals: string[];
  hasInternship: boolean;
  hasProjectLinks: boolean;
  hasCoursework: boolean;
  hasGpa: boolean;
  hasActivities: boolean;
}

export function detectStudent(resume: string, sections: SectionKey[], now = new Date()): StudentSignals {
  const text = cleanText(resume);
  const signals: string[] = [];
  const year = now.getFullYear();
  if (/\b(expected|anticipated)\b[^\n]{0,25}\b(19|20)\d{2}\b/i.test(text)) signals.push('expected graduation date');
  if (/\b(currently pursuing|pursuing (a|an|my)?\s*(b|m|bachelor|master|degree)|undergraduate|candidate for|class of (19|20)\d{2}|final[- ]year|sophomore|junior year|senior year|freshman)\b/i.test(text))
    signals.push('studying now');
  const gradYears = [...text.matchAll(/\b(?:19|20)\d{2}\s*(?:-|to)\s*((?:19|20)\d{2})\b/g)].map((m) => Number(m[1]));
  if (sections.includes('education') && gradYears.some((y) => y >= year)) signals.push('graduation year ahead');
  const hasGpa = /\b(c?gpa|grade point average|cgpa)\b/i.test(text);
  const hasCoursework = /\b(relevant\s+)?coursework\b|\bcourses?:/i.test(text);
  const hasInternship = /\bintern(ship)?s?\b|\bco-?op\b/i.test(text);
  const hasProjectLinks = /(github\.com\/[\w-]+\/[\w.-]+|https?:\/\/|\b[\w-]+\.(dev|app|io|vercel\.app|netlify\.app|github\.io)\b)/i.test(text);
  const hasActivities =
    sections.includes('leadership') ||
    sections.includes('achievements') ||
    /\b(hackathon|club|society|chapter|volunteer|competition|olympiad|ctf)\b/i.test(text);
  if (hasCoursework) signals.push('coursework listed');
  if (hasGpa && signals.length) signals.push('GPA listed');
  return {
    isStudent: signals.filter((s) => s !== 'GPA listed').length >= 1,
    signals,
    hasInternship,
    hasProjectLinks,
    hasCoursework,
    hasGpa,
    hasActivities,
  };
}

/**
 * Score a resume against a job description.
 *
 * Everything is deterministic and runs offline: no network calls, no AI model.
 * That keeps it fast, private, and easy for contributors to reason about.
 */
export function analyze(resumeInput: string, jdInput: string, opts: AnalyzeOptions = {}): AnalysisResult {
  const resume = cleanText(resumeInput);
  const jd = cleanText(jdInput);
  const { lines, sections } = parseResume(resume);
  const detected = detectStudent(resume, sections, opts.now);
  const student: StudentSignals = { ...detected, isStudent: opts.student ?? detected.isStudent };

  // ---- Skills ------------------------------------------------------
  const outsideSkills = lines
    .filter((l) => l.section !== 'skills')
    .map((l) => l.text)
    .join('\n');
  const skills: SkillHit[] = extractSkills(jd).map((s) => {
    const def = SKILLS.find((d) => d.name === s.name)!;
    return { ...s, resumeCount: countSkill(resume, def) };
  });
  const listedOnly = skills.filter((s) => {
    if (s.resumeCount === 0) return false;
    const def = SKILLS.find((d) => d.name === s.name)!;
    return countSkill(outsideSkills, def) === 0 && sections.includes('skills');
  });

  const weightOf = (s: SkillHit) => (s.importance === 'required' ? 1 : 0.5) * (1 + Math.min(s.jdCount - 1, 2) * 0.25);
  const totalWeight = skills.reduce((a, s) => a + weightOf(s), 0);
  const gotWeight = skills.reduce((a, s) => a + (s.resumeCount > 0 ? weightOf(s) : 0), 0);

  // ---- Keywords ----------------------------------------------------
  const resumeStems = new Set(words(resume).map(stem));
  const keywords: KeywordHit[] = extractKeywords(jd, skills).map((k) => ({
    ...k,
    found: k.term.split(' ').every((w) => resumeStems.has(stem(w))),
  }));
  // When the post gives us nothing to match on one side, borrow the other side's ratio.
  // When it gives us nothing at all, award nothing rather than free points.
  const rawSkill = totalWeight > 0 ? gotWeight / totalWeight : null;
  const rawKw = keywords.length ? keywords.filter((k) => k.found).length / keywords.length : null;
  const kwRatio = rawKw ?? rawSkill ?? 0;
  const skillRatio = rawSkill ?? rawKw ?? 0;

  // ---- Bullets -----------------------------------------------------
  const bullets = pickBullets(lines).map(reviewBullet);
  const quantified = bullets.filter((b) => b.quantified).length;
  const strong = bullets.filter((b) => b.strongVerb).length;
  const weak = bullets.filter((b) => b.weakOpener);
  const long = bullets.filter((b) => b.tooLong);

  // ---- Contact & sections -----------------------------------------
  const hasEmail = /[\w.+-]+@[\w-]+\.[\w.]+/.test(resume);
  const hasPhone = /(\+?\d[\d\s().-]{8,}\d)/.test(resume);
  const hasLinkedIn = /linkedin\.com|linkedin/i.test(resume);
  const hasGitHub = /github\.com|github/i.test(resume);
  const hasWorkOrProjects = sections.includes('experience') || sections.includes('projects');

  // ---- Clarity ----------------------------------------------------
  const resumeWords = wordCount(resume);
  const pronouns = (resume.match(/\b(I|me|my|myself)\b/g) ?? []).length;
  const buzz = BUZZWORDS.filter((b) => countTerm(resume, b) > 0);

  // ---- Experience -------------------------------------------------
  const reqYears = requiredYears(jd);
  const years = estimateYears(lines, opts.now);

  // ---- Area scores -------------------------------------------------
  const areas: AreaScore[] = [];
  const skillsPts = 35 * skillRatio;
  areas.push({
    area: 'skills',
    label: 'Skills match',
    score: round1(skillsPts),
    max: 35,
    note: skills.length
      ? `${skills.filter((s) => s.resumeCount > 0).length} of ${skills.length} skills from the job found`
      : keywords.length
        ? 'No known skills detected in the job post, so this follows keyword match'
        : 'No skills or key terms found in the job post',
  });

  areas.push({
    area: 'keywords',
    label: 'Keyword coverage',
    score: round1(25 * kwRatio),
    max: 25,
    note: keywords.length
      ? `${keywords.filter((k) => k.found).length} of ${keywords.length} key terms covered`
      : 'No key terms found in the job post. Paste the full description for a better read',
  });

  let impactPts = 0;
  if (bullets.length) {
    const q = Math.min(1, quantified / bullets.length / 0.6);
    const v = Math.min(1, strong / bullets.length / 0.8);
    impactPts = 15 * (0.6 * q + 0.4 * v) - Math.min(3, weak.length * 0.75);
  }
  areas.push({
    area: 'impact',
    label: 'Impact',
    score: round1(Math.max(0, impactPts)),
    max: 15,
    note: bullets.length
      ? `${quantified} of ${bullets.length} bullets have numbers, ${strong} start with a strong verb`
      : 'No bullet points found',
  });

  const structurePts =
    (hasEmail ? 2 : 0) +
    (hasPhone ? 1 : 0) +
    (hasWorkOrProjects ? 2 : 0) +
    (sections.includes('education') ? 2 : 0) +
    (sections.includes('skills') ? 2 : 0) +
    (bullets.length >= 3 ? 1 : 0);
  areas.push({
    area: 'structure',
    label: 'Structure',
    score: structurePts,
    max: 10,
    note: `${sections.length} sections detected`,
  });

  let clarityPts = 10;
  clarityPts -= Math.min(3, pronouns * 0.5);
  clarityPts -= Math.min(2, buzz.length * 0.5);
  clarityPts -= Math.min(2, long.length * 0.5);
  if (resumeWords < 200) clarityPts -= 3;
  else if (resumeWords > 1000) clarityPts -= 2;
  areas.push({
    area: 'clarity',
    label: 'Clarity',
    score: round1(Math.max(0, clarityPts)),
    max: 10,
    note: `${resumeWords} words`,
  });

  // Students: internships and real projects stand in for years when the post
  // asks for little experience.
  const studentCredit = student.isStudent && (student.hasInternship || sections.includes('projects')) ? 1 : 0;
  const effectiveYears = reqYears !== null && reqYears <= 2 ? Math.max(years, studentCredit * reqYears) : years;
  const expPts = reqYears === null ? 5 : 5 * Math.min(1, effectiveYears / reqYears);
  areas.push({
    area: 'experience',
    label: 'Experience',
    score: round1(expPts),
    max: 5,
    note:
      reqYears === null
        ? 'No minimum years stated'
        : effectiveYears > years
          ? `Asks for ${reqYears}+ years; your internships and projects count as a student`
          : `Asks for ${reqYears}+ years, found about ${years}`,
  });

  const score = Math.max(0, Math.min(100, Math.round(areas.reduce((a, s) => a + s.score, 0))));

  // ---- Suggestions -------------------------------------------------
  const suggestions: Suggestion[] = [];
  const missingReq = skills.filter((s) => s.importance === 'required' && s.resumeCount === 0);
  const missingPref = skills.filter((s) => s.importance === 'preferred' && s.resumeCount === 0);
  const missingKw = keywords.filter((k) => !k.found);

  if (!hasEmail) {
    suggestions.push({
      id: 'no-email',
      severity: 'high',
      area: 'structure',
      title: 'Add an email address',
      detail: 'We could not find an email. Put your email and phone at the very top so a recruiter can reach you.',
    });
  }
  if (missingReq.length) {
    suggestions.push({
      id: 'missing-required',
      severity: 'high',
      area: 'skills',
      title: `Add ${missingReq.length} required skill${missingReq.length > 1 ? 's' : ''} you actually have`,
      detail:
        'The job lists these as requirements and your resume never mentions them. If you have used them, name them inside a bullet that shows where and how. Never add a skill you cannot talk about in an interview.',
      examples: list(missingReq.map((s) => s.name), 10),
    });
  }
  if (bullets.length && quantified / bullets.length < 0.6) {
    const ratio = quantified / bullets.length;
    suggestions.push({
      id: 'quantify',
      severity: ratio < 0.3 ? 'high' : 'medium',
      area: 'impact',
      title: 'Put numbers on your results',
      detail: `Only ${quantified} of ${bullets.length} bullets include a number. Add scale or outcome: users served, % faster, hours saved, rank, grade, team size.`,
      examples: bullets
        .filter((b) => !b.quantified && b.rewrite && !b.weakOpener)
        .slice(0, 3)
        .map((b) => b.rewrite!),
    });
  }
  if (!hasWorkOrProjects) {
    suggestions.push({
      id: 'no-experience',
      severity: 'high',
      area: 'structure',
      title: 'Add an Experience or Projects section',
      detail:
        'We could not find either heading. Students: a Projects section with 2 to 3 strong projects counts. Use a clear heading such as "Experience" or "Projects".',
    });
  }
  if (!bullets.length) {
    suggestions.push({
      id: 'no-bullets',
      severity: 'high',
      area: 'impact',
      title: 'Write your experience as bullet points',
      detail: 'Short bullets that start with a verb and end with a result are far easier to skim than paragraphs.',
    });
  }
  if (weak.length) {
    suggestions.push({
      id: 'weak-openers',
      severity: 'medium',
      area: 'impact',
      title: 'Swap weak openers for action verbs',
      detail: `${weak.length} bullet${weak.length > 1 ? 's start' : ' starts'} with phrases like "${weak[0].weakOpener}". Lead with what you did.`,
      examples: weak.slice(0, 3).map((b) => b.rewrite ?? b.text),
    });
  }
  if (missingKw.length && keywords.length) {
    suggestions.push({
      id: 'missing-keywords',
      severity: missingKw.length / keywords.length > 0.5 ? 'medium' : 'low',
      area: 'keywords',
      title: 'Mirror the job post’s language',
      detail:
        'These terms come up in the job post but not in your resume. Where they honestly describe your work, use the same words, because recruiters and ATS filters scan for them.',
      examples: list(missingKw.map((k) => k.term), 10),
    });
  }
  if (missingPref.length) {
    suggestions.push({
      id: 'missing-preferred',
      severity: 'medium',
      area: 'skills',
      title: 'Mention nice-to-have skills if they apply',
      detail: 'These are listed as preferred. They will not sink you, but each one you can show helps you stand out.',
      examples: list(missingPref.map((s) => s.name)),
    });
  }
  if (listedOnly.length) {
    suggestions.push({
      id: 'show-dont-list',
      severity: 'low',
      area: 'skills',
      title: 'Show skills in action, not only in a list',
      detail:
        'These appear only in your skills section. Add each one to a bullet that proves it, for example "Built a dashboard in Tableau that…".',
      examples: list(listedOnly.map((s) => s.name)),
    });
  }
  if (reqYears !== null && effectiveYears < reqYears) {
    suggestions.push({
      id: 'experience-gap',
      severity: years < reqYears / 2 ? 'medium' : 'low',
      area: 'experience',
      title: `The role asks for ${reqYears}+ years`,
      detail: `We estimated about ${years} years from your dates. Include internships, freelance work and substantial projects with dates, and make sure every role has a start and end month.`,
    });
  }
  if (!sections.includes('skills')) {
    suggestions.push({
      id: 'no-skills-section',
      severity: 'medium',
      area: 'structure',
      title: 'Add a Skills section',
      detail: 'A short, grouped list (Languages, Frameworks, Tools) helps ATS filters and skimmers find your stack fast.',
    });
  }
  if (!sections.includes('education')) {
    suggestions.push({
      id: 'no-education',
      severity: 'medium',
      area: 'structure',
      title: 'Add an Education section',
      detail: 'Include your degree, school, graduation month and year, and your GPA if it is strong.',
    });
  }
  if (resumeWords < 200) {
    suggestions.push({
      id: 'too-short',
      severity: 'medium',
      area: 'clarity',
      title: 'Your resume looks thin',
      detail: `About ${resumeWords} words. Aim for 350 to 700 for a one-page resume: add projects, coursework or activities with results.`,
    });
  } else if (resumeWords > 1000) {
    suggestions.push({
      id: 'too-long',
      severity: 'medium',
      area: 'clarity',
      title: 'Trim it down',
      detail: `About ${resumeWords} words. Students and early-career folks should fit on one page. Cut older or less relevant bullets first.`,
    });
  }
  if (strong < bullets.length * 0.8 && bullets.length) {
    const offenders = bullets.filter((b) => !b.strongVerb && !b.weakOpener).slice(0, 3);
    if (offenders.length) {
      suggestions.push({
        id: 'action-verbs',
        severity: 'low',
        area: 'impact',
        title: 'Start every bullet with a past-tense verb',
        detail: 'Built, Led, Reduced, Shipped, Analyzed. It makes each line read as an achievement.',
        examples: offenders.map((b) => b.text),
      });
    }
  }
  if (pronouns > 0) {
    suggestions.push({
      id: 'pronouns',
      severity: 'low',
      area: 'clarity',
      title: 'Drop “I”, “me” and “my”',
      detail: `Found ${pronouns}. Resumes are written in implied first person: "Built X", not "I built X".`,
    });
  }
  if (buzz.length) {
    suggestions.push({
      id: 'buzzwords',
      severity: 'low',
      area: 'clarity',
      title: 'Replace buzzwords with proof',
      detail: 'Recruiters skip these. Show the quality with an example instead of claiming it.',
      examples: buzz,
    });
  }
  if (long.length) {
    suggestions.push({
      id: 'long-bullets',
      severity: 'low',
      area: 'clarity',
      title: 'Split long bullets',
      detail: `${long.length} bullet${long.length > 1 ? 's are' : ' is'} over 35 words. Keep each to one or two lines.`,
      examples: long.slice(0, 2).map((b) => b.text.slice(0, 120) + (b.text.length > 120 ? '…' : '')),
    });
  }
  const isTech = skills.some((s) => TECH_CATEGORIES.has(s.category));
  if (!hasLinkedIn) {
    suggestions.push({
      id: 'linkedin',
      severity: 'low',
      area: 'structure',
      title: 'Add your LinkedIn URL',
      detail: 'Most recruiters will look you up. Make it easy with a short custom URL in your header.',
    });
  }
  if (isTech && !hasGitHub) {
    suggestions.push({
      id: 'github',
      severity: 'low',
      area: 'structure',
      title: 'Link your GitHub or portfolio',
      detail: 'For a technical role, a link to real code or shipped work is one of the strongest signals you can give.',
    });
  }
  if (!hasPhone) {
    suggestions.push({
      id: 'no-phone',
      severity: 'low',
      area: 'structure',
      title: 'Add a phone number',
      detail: 'Some recruiters prefer a quick call to schedule interviews.',
    });
  }
  if (!sections.includes('summary') && missingReq.length + missingKw.length > 2) {
    const top = skills
      .filter((s) => s.resumeCount > 0)
      .slice(0, 3)
      .map((s) => s.name);
    suggestions.push({
      id: 'summary',
      severity: 'low',
      area: 'keywords',
      title: 'Consider a two-line summary tailored to this job',
      detail: 'A short summary at the top is the easiest place to echo the job title and your strongest matching skills.',
      examples: top.length ? [`[Role] with hands-on ${top.join(', ')} experience, who has [your best result].`] : undefined,
    });
  }

  if (student.isStudent) {
    if (!sections.includes('projects')) {
      suggestions.push({
        id: 'student-projects',
        severity: 'high',
        area: 'structure',
        title: 'Add a Projects section',
        detail:
          'As a student, projects are your proof. Pick 2 or 3 that use skills from this job, and give each one a line on what you built, the tools, and a result.',
      });
    }
    if (!student.hasInternship) {
      suggestions.push({
        id: 'student-internship',
        severity: 'medium',
        area: 'experience',
        title: 'Show any internship-style experience',
        detail:
          'Employers say that between two equal candidates they overwhelmingly pick the one with an internship (NACE Job Outlook 2026). No internship yet? Research assistant roles, freelance work, open source and campus jobs count. List them under Experience.',
      });
    }
    if (sections.includes('projects') && !student.hasProjectLinks) {
      suggestions.push({
        id: 'student-links',
        severity: 'low',
        area: 'structure',
        title: 'Link your projects',
        detail: 'Add a GitHub repo or live demo link next to each project so a recruiter can check your work in one click.',
      });
    }
    if (!student.hasCoursework) {
      suggestions.push({
        id: 'student-coursework',
        severity: 'low',
        area: 'keywords',
        title: 'List 3 to 5 relevant courses',
        detail: 'A "Relevant coursework" line under Education is an easy, honest place to match words from the job post.',
      });
    }
    if (!student.hasActivities) {
      suggestions.push({
        id: 'student-activities',
        severity: 'low',
        area: 'structure',
        title: 'Add activities that show teamwork',
        detail:
          'Clubs, hackathons, volunteering or competitions show teamwork and problem solving, which employers rank as the top skills on student resumes (NACE Job Outlook 2026).',
      });
    }
  }

  const order = { high: 0, medium: 1, low: 2 } as const;
  suggestions.sort((a, b) => order[a.severity] - order[b.severity]);

  return {
    score,
    verdict: verdictFor(score),
    areas,
    skills: skills.sort(
      (a, b) =>
        (a.importance === b.importance ? 0 : a.importance === 'required' ? -1 : 1) || b.jdCount - a.jdCount,
    ),
    keywords,
    bullets,
    sections,
    suggestions,
    student,
    stats: {
      resumeWords,
      jdWords: wordCount(jd),
      bulletCount: bullets.length,
      quantifiedBullets: quantified,
      strongVerbBullets: strong,
      requiredYears: reqYears,
      resumeYears: years,
      hasEmail,
      hasPhone,
      hasLinkedIn,
      hasGitHub,
    },
  };
}

