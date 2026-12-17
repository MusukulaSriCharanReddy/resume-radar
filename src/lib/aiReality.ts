/**
 * Optional AI Reality Check.
 *
 * Off by default. It only runs when the user pastes their own Anthropic API key
 * and ticks the consent box. The request goes straight from the browser to the
 * Anthropic API: there is no Resume Radar server in between, and the key is kept
 * in sessionStorage (or localStorage if the user asks us to remember it).
 *
 * The model is grounded with the same cited data the offline Reality Check uses,
 * and told to quote only those sources, so its advice stays tied to real numbers.
 */
import Anthropic from '@anthropic-ai/sdk';
import { FUTURE_SKILLS, ROLE_OUTLOOKS, SOURCES, STUDENT_FACTS } from '../data/outlook';
import type { AnalysisResult } from '../engine';
import type { RealityCheckResult } from '../engine/reality';

import { AI_MODEL } from './aiModel';
export { AI_MODEL };

export interface AiReality {
  reality: string;
  hireable_now: 'yes' | 'stretch' | 'not_yet';
  strengths: string[];
  gaps_today: Array<{ skill: string; why: string; fix: string }>;
  future_skills: Array<{ skill: string; why: string; source_ids: string[]; first_step: string }>;
  ninety_day_plan: Array<{ weeks: string; focus: string; outcome: string }>;
  project_ideas: Array<{ title: string; description: string; skills: string[] }>;
  bullet_rewrites: Array<{ before: string; after: string }>;
}

const str = { type: 'string' } as const;
const strArr = { type: 'array', items: str } as const;
const obj = (props: Record<string, unknown>) => ({
  type: 'object',
  properties: props,
  required: Object.keys(props),
  additionalProperties: false,
});

const SCHEMA = obj({
  reality: str,
  hireable_now: { type: 'string', enum: ['yes', 'stretch', 'not_yet'] },
  strengths: strArr,
  gaps_today: { type: 'array', items: obj({ skill: str, why: str, fix: str }) },
  future_skills: { type: 'array', items: obj({ skill: str, why: str, source_ids: strArr, first_step: str }) },
  ninety_day_plan: { type: 'array', items: obj({ weeks: str, focus: str, outcome: str }) },
  project_ideas: { type: 'array', items: obj({ title: str, description: str, skills: strArr }) },
  bullet_rewrites: { type: 'array', items: obj({ before: str, after: str }) },
});

function groundingData(): string {
  return JSON.stringify(
    {
      sources: SOURCES.map(({ id, publisher, title, year }) => ({ id, publisher, title, year })),
      rising_skills: FUTURE_SKILLS.map((f) => ({ name: f.name, why: f.why, evidence: f.evidence })),
      role_outlooks: ROLE_OUTLOOKS.map((r) => ({ name: r.name, growth: r.growth, median_pay: r.medianPay, ai_note: r.aiNote, next_skills: r.nextSkills })),
      student_facts: STUDENT_FACTS,
    },
    null,
    1,
  );
}

const SYSTEM = `You are Radar, a candid career coach for students and early-career job seekers.
You give a reality check on a resume for one specific job post: honest about gaps, specific about fixes, and encouraging without flattery.

Look beyond today's match. Jobs are changing quickly as AI spreads, so also tell the student which skills will matter for this kind of role over the next 3 to 5 years and how to start building them.

Ground rules:
- Base market claims only on the cited data below. Put the matching source ids in source_ids. Never invent statistics, salaries or sources. If the data does not cover something, give your view without numbers.
- Never suggest adding a skill or experience the student does not have. Suggest how to gain it.
- Be concrete: name tools, project ideas and first steps a student can start this week for free or cheaply.
- Keep each string short (1 to 2 sentences). Give 2 to 4 items per list, and 3 phases in the 90-day plan.
- bullet_rewrites: rewrite 2 or 3 real bullets from the resume. Keep them truthful; use [brackets] for numbers the student must fill in.
- Write in plain, friendly English. No emojis.

Cited data:
${groundingData()}`;

/** Remove email addresses and phone numbers before sending, when asked. */
export function redactContact(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]')
    .replace(/\+?\d[\d\s().-]{8,}\d/g, '[phone]');
}

export interface AiRequest {
  apiKey: string;
  resume: string;
  jd: string;
  analysis: AnalysisResult;
  reality: RealityCheckResult;
  redact: boolean;
  signal?: AbortSignal;
  /** For tests: a fetch to use instead of the browser's. */
  fetch?: typeof globalThis.fetch;
}

export async function runAiReality({ apiKey, resume, jd, analysis, reality, redact, signal, fetch }: AiRequest): Promise<AiReality> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1, ...(fetch ? { fetch } : {}) });
  const summary = {
    match_score: analysis.score,
    verdict: analysis.verdict,
    missing_required_skills: analysis.skills.filter((s) => s.importance === 'required' && !s.resumeCount).map((s) => s.name),
    missing_keywords: analysis.keywords.filter((k) => !k.found).map((k) => k.term),
    is_student: analysis.student.isStudent,
    detected_role: reality.role?.name ?? 'unknown',
    future_skills_not_shown: reality.futureSkills.filter((f) => !f.shownBy.length).map((f) => f.skill.name),
  };

  const response = await client.beta.messages.create(
    {
      model: AI_MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      system: SYSTEM,
      messages: [
        {
          role: 'user',
          content: `<job_post>\n${jd}\n</job_post>\n\n<resume>\n${redact ? redactContact(resume) : resume}\n</resume>\n\n<offline_analysis>\n${JSON.stringify(summary)}\n</offline_analysis>\n\nGive me my reality check for this job.`,
        },
      ],
    },
    { signal },
  );

  if (response.stop_reason === 'refusal') throw new Error('The model declined this request. Try editing the text and run it again.');
  if (response.stop_reason === 'max_tokens') throw new Error('The answer was cut off. Please try again.');
  const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
  try {
    return JSON.parse(text) as AiReality;
  } catch {
    throw new Error('The AI answer could not be read. Please try again.');
  }
}

/** Turn SDK errors into messages a student can act on. */
export function explainAiError(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) return 'That API key was not accepted. Check it in the Claude Console and paste it again.';
  if (err instanceof Anthropic.PermissionDeniedError) return 'This API key does not have access to the model. Check your Console workspace settings.';
  if (err instanceof Anthropic.RateLimitError) return 'Rate limit reached for your key. Wait a minute and try again.';
  if (err instanceof Anthropic.APIConnectionError) return 'Could not reach the API. Check your internet connection.';
  if (err instanceof Anthropic.APIError) return `The API returned an error (${err.status ?? 'unknown'}). ${err.message}`;
  if (err instanceof Error) return err.message;
  return 'Something went wrong.';
}
