import { describe, expect, it } from 'vitest';
import { analyze, extractSkills, extractKeywords, requiredYears, reviewBullet, parseResume, estimateYears } from '../src/engine/index.ts';
import { pastTense } from '../src/engine/analyze.ts';
import { countTerm } from '../src/engine/text.ts';
import { SAMPLE_JOBS, SAMPLE_RESUME } from '../src/data/samples.ts';

const NOW = new Date('2026-12-17');

describe('term matching', () => {
  it('does not match Java inside JavaScript', () => {
    expect(countTerm('We use JavaScript daily', 'java')).toBe(0);
    expect(countTerm('Java and JavaScript', 'java')).toBe(1);
  });
  it('does not match C inside C++ or C#', () => {
    expect(countTerm('C++ and C# only', 'C', true)).toBe(0);
    expect(countTerm('Embedded C, C++', 'C', true)).toBe(1);
  });
  it('treats node and node.js as different terms', () => {
    expect(countTerm('Built with Node.js', 'node')).toBe(0);
    expect(countTerm('Built with Node.js', 'node.js')).toBe(1);
  });
  it('matches multi-word skills across spaces and hyphens', () => {
    expect(countTerm('strong machine-learning background', 'machine learning')).toBe(1);
  });
});

describe('extractSkills', () => {
  it('separates required and preferred skills', () => {
    const jd = `Requirements\n- Python and SQL\n\nNice to have\n- Tableau`;
    const skills = extractSkills(jd);
    expect(skills.find((s) => s.name === 'Python')?.importance).toBe('required');
    expect(skills.find((s) => s.name === 'Tableau')?.importance).toBe('preferred');
  });
  it('marks inline "a plus" mentions as preferred', () => {
    const skills = extractSkills('Docker experience is a plus');
    expect(skills[0]).toMatchObject({ name: 'Docker', importance: 'preferred' });
  });
  it('does not treat the verb "go" or "excel" as skills', () => {
    const names = extractSkills('You will go above and beyond and excel at teamwork').map((s) => s.name);
    expect(names).not.toContain('Go');
    expect(names).not.toContain('Excel');
  });
  it('resolves aliases to one canonical skill', () => {
    const names = extractSkills('Experience with ReactJS, k8s and Postgres').map((s) => s.name);
    expect(names).toEqual(expect.arrayContaining(['React', 'Kubernetes', 'PostgreSQL']));
  });
});

describe('extractKeywords', () => {
  it('skips the company name and generic job-post words', () => {
    const jd = SAMPLE_JOBS.find((j) => j.id === 'data-analyst')!.text;
    const terms = extractKeywords(jd, extractSkills(jd)).map((k) => k.term);
    expect(terms).not.toContain('northwind');
    expect(terms).not.toContain('experience');
    expect(terms).toContain('analyst');
  });
});

describe('requiredYears', () => {
  it('reads "3+ years of experience"', () => {
    expect(requiredYears('3+ years of experience with React')).toBe(3);
  });
  it('reads ranges and takes the lower bound', () => {
    expect(requiredYears('2-4 years of professional experience')).toBe(2);
  });
  it('returns null when nothing is stated', () => {
    expect(requiredYears('Great culture and snacks')).toBeNull();
  });
});

describe('resume parsing', () => {
  it('finds standard section headings', () => {
    const { sections } = parseResume(SAMPLE_RESUME);
    expect(sections).toEqual(['education', 'experience', 'projects', 'skills']);
  });
  it.each(['Licenses & Certifications', 'Certifications and Licences', 'Professional Certifications'])(
    'recognises the standalone heading %s',
    (heading) => {
      const { sections, lines } = parseResume(`${heading}:\nCertification for Cloud Testing`);
      expect(sections).toEqual(['certifications']);
      expect(lines).toEqual([{ text: 'Certification for Cloud Testing', section: 'certifications', bullet: false }]);
    },
  );
  it.each(['Publications', 'Selected Publications', 'Research', 'Research and Publications'])(
    'separates %s entries from work experience',
    (heading) => {
      const { sections, lines } = parseResume(
        `Experience\nEngineer, Jan 2023 - Jan 2025\n${heading}:\nResearch methods paper, 2017 - 2021\nPublications overview`,
      );
      expect(sections).toEqual(['experience', 'publications']);
      expect(lines[1].section).toBe('publications');
      expect(lines[2].text).toBe('Publications overview');
      expect(estimateYears(lines, NOW)).toBe(2);
    },
  );
  it('glues wrapped PDF lines back onto their bullet', () => {
    const { lines } = parseResume('Experience\n- Built a thing that\nsaved 10 hours a week');
    expect(lines[0].text).toBe('Built a thing that saved 10 hours a week');
  });
  it('estimates years from date ranges but ignores education', () => {
    const { lines } = parseResume('Education\nBS 2018 - 2022\nExperience\nEngineer, Jan 2023 - Jan 2025');
    expect(estimateYears(lines, NOW)).toBe(2);
  });
});

describe('bullet review', () => {
  it('flags weak openers and suggests a rewrite', () => {
    const r = reviewBullet('Responsible for updating the website');
    expect(r.weakOpener).toBe('Responsible for');
    expect(r.rewrite?.startsWith('Updated the website')).toBe(true);
  });
  it('recognises quantified, strong bullets', () => {
    const r = reviewBullet('Reduced load time by 35% with code splitting');
    expect(r).toMatchObject({ quantified: true, strongVerb: true, rewrite: undefined });
  });
  it('turns gerunds into past tense', () => {
    expect(pastTense('updating')).toBe('Updated');
    expect(pastTense('planning')).toBe('Planned');
    expect(pastTense('studying')).toBe('Studied');
    expect(pastTense('writing')).toBe('Wrote');
  });
});

describe('analyze', () => {
  it('returns a score between 0 and 100 whose areas add up', () => {
    for (const job of SAMPLE_JOBS) {
      const r = analyze(SAMPLE_RESUME, job.text, { now: NOW });
      expect(r.score).toBeGreaterThanOrEqual(0);
      expect(r.score).toBeLessThanOrEqual(100);
      const sum = r.areas.reduce((a, s) => a + s.score, 0);
      expect(Math.abs(sum - r.score)).toBeLessThanOrEqual(1);
      expect(r.areas.reduce((a, s) => a + s.max, 0)).toBe(100);
    }
  });
  it('ranks the sample student higher for the frontend internship than for backend', () => {
    const fe = analyze(SAMPLE_RESUME, SAMPLE_JOBS[0].text, { now: NOW }).score;
    const be = analyze(SAMPLE_RESUME, SAMPLE_JOBS[3].text, { now: NOW }).score;
    expect(fe).toBeGreaterThan(be);
  });
  it('scores a tailored resume higher than an untailored one', () => {
    const jd = SAMPLE_JOBS[1].text;
    const before = analyze(SAMPLE_RESUME, jd, { now: NOW }).score;
    const tailored = SAMPLE_RESUME.replace(
      'Skills',
      'Analytics\n- Built Tableau and Power BI dashboards on SQL sales data for 3 store managers\n- Ran A/B testing on promotions with Pandas and statistics, lifting conversions 8%\n\nSkills',
    );
    expect(analyze(tailored, jd, { now: NOW }).score).toBeGreaterThan(before);
  });
  it('puts high-severity suggestions first', () => {
    const r = analyze('just some text', SAMPLE_JOBS[0].text, { now: NOW });
    const sev = r.suggestions.map((s) => s.severity);
    expect(sev[0]).toBe('high');
    expect(sev.indexOf('low')).toBeGreaterThan(sev.lastIndexOf('high'));
  });
  it('handles empty input without throwing', () => {
    expect(() => analyze('', '')).not.toThrow();
  });
});
