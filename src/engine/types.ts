import type { SkillCategory } from './skills.ts';
import type { SectionKey } from './lexicon.ts';

export type Importance = 'required' | 'preferred';
export type Severity = 'high' | 'medium' | 'low';

export interface SkillHit {
  name: string;
  category: SkillCategory;
  importance: Importance;
  /** How many times the job description mentions it. */
  jdCount: number;
  /** How many times the resume mentions it (0 when missing). */
  resumeCount: number;
}

export interface KeywordHit {
  term: string;
  jdCount: number;
  found: boolean;
}

export interface BulletReview {
  text: string;
  quantified: boolean;
  strongVerb: boolean;
  weakOpener?: string;
  tooLong: boolean;
  /** A suggested rewrite skeleton, only for bullets worth fixing. */
  rewrite?: string;
}

export interface Suggestion {
  id: string;
  severity: Severity;
  area: ScoreArea;
  title: string;
  detail: string;
  /** Optional concrete examples (missing terms, offending phrases, rewrites). */
  examples?: string[];
}

export type ScoreArea = 'skills' | 'keywords' | 'impact' | 'structure' | 'clarity' | 'experience';

export interface AreaScore {
  area: ScoreArea;
  label: string;
  score: number; // points earned
  max: number; // points available
  note: string;
}

export interface AnalysisResult {
  score: number; // 0 to 100
  verdict: 'Strong match' | 'Good match' | 'Fair match' | 'Needs work';
  areas: AreaScore[];
  skills: SkillHit[];
  keywords: KeywordHit[];
  bullets: BulletReview[];
  sections: SectionKey[];
  suggestions: Suggestion[];
  student: {
    isStudent: boolean;
    signals: string[];
    hasInternship: boolean;
    hasProjectLinks: boolean;
    hasCoursework: boolean;
    hasGpa: boolean;
    hasActivities: boolean;
  };
  stats: {
    resumeWords: number;
    jdWords: number;
    bulletCount: number;
    quantifiedBullets: number;
    strongVerbBullets: number;
    requiredYears: number | null;
    resumeYears: number;
    hasEmail: boolean;
    hasPhone: boolean;
    hasLinkedIn: boolean;
    hasGitHub: boolean;
  };
}
