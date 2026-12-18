/**
 * Reality Check: looks past "does my resume match this post today?" and asks
 * "am I building the skills this kind of job will need over the next few years?"
 *
 * Fully offline and deterministic. All market data comes from cited sources in
 * src/data/outlook.ts.
 */
import { FUTURE_SKILLS, ROLE_OUTLOOKS, SOURCES, type FutureSkill, type RoleOutlook, type Source } from '../data/outlook.ts';
import { SKILLS } from './skills.ts';
import { cleanText, countTerm } from './text.ts';

export interface FutureSkillCheck {
  skill: FutureSkill;
  /** Terms from the resume that show this skill. Empty when not shown. */
  shownBy: string[];
  /** True when this skill is a top priority for the detected role. */
  priority: boolean;
}

export interface NextSkillCheck {
  name: string;
  have: boolean;
}

export type Quadrant = 'future-ready' | 'strong-today' | 'building' | 'early';

export interface RealityCheckResult {
  role: RoleOutlook | null;
  futureSkills: FutureSkillCheck[];
  nextSkills: NextSkillCheck[];
  /** 0 to 100: how many of the rising skills the resume already shows, priority skills weighted double. */
  readiness: number;
  quadrant: Quadrant;
  headline: string;
  summary: string;
  sources: Source[];
}

/** Pick the role family that best fits the job post. Title words count triple. */
export function detectRole(jd: string): RoleOutlook | null {
  const text = cleanText(jd);
  const title = text.split('\n').find((l) => l.trim()) ?? '';
  let best: { role: RoleOutlook; score: number } | null = null;
  for (const role of ROLE_OUTLOOKS) {
    let score = 0;
    for (const m of role.match) {
      score += countTerm(title, m) * 3;
      score += Math.min(2, countTerm(text, m));
    }
    // Earlier, more specific families win ties (ML before data before software).
    if (score > 0 && (!best || score > best.score)) best = { role, score };
  }
  return best?.role ?? null;
}

function hasSkillByName(resume: string, name: string): boolean {
  const def = SKILLS.find((s) => s.name === name);
  const terms = def ? [{ t: def.name, cs: !!def.caseSensitive }, ...(def.aliases ?? []).map((a) => ({ t: a, cs: false }))] : [{ t: name, cs: false }];
  return terms.some(({ t, cs }) => countTerm(resume, cs ? t : t.toLowerCase(), cs) > 0);
}

export function realityCheck(resumeInput: string, jdInput: string, matchScore?: number): RealityCheckResult {
  const resume = cleanText(resumeInput);
  const role = detectRole(jdInput);
  const priorities = new Set(role?.priorities ?? ['ai-literacy', 'data-literacy', 'verify-ai', 'collaboration']);

  const futureSkills: FutureSkillCheck[] = FUTURE_SKILLS.map((skill) => ({
    skill,
    shownBy: skill.detect.filter((t) => countTerm(resume, t) > 0).slice(0, 4),
    priority: priorities.has(skill.id),
  })).sort((a, b) => Number(b.priority) - Number(a.priority));

  let got = 0;
  let total = 0;
  for (const f of futureSkills) {
    const w = f.priority ? 2 : 1;
    total += w;
    if (f.shownBy.length) got += w;
  }
  const readiness = total ? Math.round((got / total) * 100) : 0;

  const nextSkills = (role?.nextSkills ?? []).map((name) => ({ name, have: hasSkillByName(resume, name) }));

  const today = matchScore ?? 50;
  const quadrant: Quadrant =
    today >= 65 && readiness >= 60 ? 'future-ready' : today >= 65 ? 'strong-today' : readiness >= 60 ? 'building' : 'early';

  const missingPriority = futureSkills.filter((f) => f.priority && !f.shownBy.length).map((f) => f.skill.name.charAt(0).toLowerCase() + f.skill.name.slice(1));
  const roleName = role ? role.name.toLowerCase() : 'this kind of role';
  const HEADLINES: Record<Quadrant, string> = {
    'future-ready': 'Ready now, and building the right skills for what’s next.',
    'strong-today': 'A good fit today, but thin on the skills this field is moving toward.',
    building: 'Some gaps for this post today, but you already show skills that are rising.',
    early: 'Early days: there are gaps for this post and for where the field is heading. The steps below show where to start.',
  };
  const summary =
    missingPriority.length === 0
      ? `Your resume already shows every skill we track as a priority for ${roleName}. Keep adding proof: numbers, links and shipped work.`
      : `For ${roleName}, the sources we track point to ${listJoin(missingPriority)} as ${missingPriority.length === 1 ? 'a skill that matters' : 'skills that matter'} more each year. Your resume doesn’t show ${missingPriority.length === 1 ? 'it' : 'them'} yet.`;

  const used = new Set<string>();
  if (role?.growth) used.add(role.growth.source);
  if (role) used.add(role.aiNote.source);
  for (const f of futureSkills) for (const e of f.skill.evidence) used.add(e.source);

  return {
    role,
    futureSkills,
    nextSkills,
    readiness,
    quadrant,
    headline: HEADLINES[quadrant],
    summary,
    sources: SOURCES.filter((s) => used.has(s.id)),
  };
}

function listJoin(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
