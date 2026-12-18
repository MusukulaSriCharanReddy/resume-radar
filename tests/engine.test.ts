import { describe, expect, it } from 'vitest';
import { analyze, extractSkills, extractKeywords, requiredYears, reviewBullet, parseResume, estimateYears } from '../src/engine/index.ts';
import { pastTense } from '../src/engine/analyze.ts';
import { countTerm } from '../src/engine/text.ts';
import { SAMPLE_JOBS, SAMPLE_RESUME } from '../src/data/samples.ts';
import { realityCheck, detectRole, detectStudent, parseResume as parse2 } from '../src/engine/index.ts';
import { FUTURE_SKILLS, ROLE_OUTLOOKS, SOURCES } from '../src/data/outlook.ts';
import { runAiReality, redactContact } from '../src/lib/aiReality.ts';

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


describe('outlook data', () => {
  it('cites a known source for every fact', () => {
    const ids = new Set(SOURCES.map((s) => s.id));
    for (const f of FUTURE_SKILLS) for (const e of f.evidence) expect(ids.has(e.source)).toBe(true);
    for (const r of ROLE_OUTLOOKS) {
      expect(ids.has(r.aiNote.source)).toBe(true);
      if (r.growth) expect(ids.has(r.growth.source)).toBe(true);
      for (const p of r.priorities) expect(FUTURE_SKILLS.some((f) => f.id === p)).toBe(true);
    }
  });
  it('uses https links everywhere', () => {
    for (const s of SOURCES) expect(s.url.startsWith('https://')).toBe(true);
    for (const f of FUTURE_SKILLS) for (const l of f.learn) expect(l.url.startsWith('https://')).toBe(true);
  });
});

describe('reality check', () => {
  it('detects the role family from the job title', () => {
    expect(detectRole('Machine Learning Engineer, New Grad - Quanta')?.id).toBe('ml');
    expect(detectRole('Junior Data Analyst - Northwind')?.id).toBe('data');
    expect(detectRole('Security Analyst Intern')?.id).toBe('security');
    expect(detectRole('Frontend Developer Intern')?.id).toBe('software');
    expect(detectRole('Product Designer')?.id).toBe('design');
    expect(detectRole('Customer Support Specialist')?.id).toBe('support');
    expect(detectRole('Barista')).toBeNull();
  });
  it('rewards resumes that show rising skills', () => {
    const jd = SAMPLE_JOBS[0].text;
    const before = realityCheck(SAMPLE_RESUME, jd).readiness;
    const after = realityCheck(
      SAMPLE_RESUME + '\n- Built a study helper with the OpenAI API and LLMs; contributed to an open source project',
      jd,
    ).readiness;
    expect(after).toBeGreaterThan(before);
  });
  it('lists sources that back every claim it shows', () => {
    const r = realityCheck(SAMPLE_RESUME, SAMPLE_JOBS[2].text, 40);
    expect(r.role?.id).toBe('ml');
    expect(r.sources.map((s) => s.id)).toEqual(expect.arrayContaining(['wef-2025', 'bls-ooh']));
    expect(['building', 'early']).toContain(r.quadrant);
  });
});

describe('student mode', () => {
  it('detects a student resume', () => {
    const { sections } = parse2(SAMPLE_RESUME);
    expect(detectStudent(SAMPLE_RESUME, sections, NOW).isStudent).toBe(true);
  });
  it('does not flag an experienced professional', () => {
    const pro = 'Experience\nSenior Engineer, Acme, Jan 2015 - Present\n- Led a team of 8\nEducation\nBS Computer Science 2010 - 2014';
    expect(detectStudent(pro, parse2(pro).sections, NOW).isStudent).toBe(false);
  });
  it('lets internships and projects stand in for 1-2 years of experience', () => {
    const jd = 'Analyst\nRequirements\n- 1+ years of experience with SQL';
    const student = analyze(SAMPLE_RESUME, jd, { now: NOW });
    const forcedOff = analyze(SAMPLE_RESUME, jd, { now: NOW, student: false });
    const exp = (r: typeof student) => r.areas.find((a) => a.area === 'experience')!.score;
    expect(exp(student)).toBeGreaterThan(exp(forcedOff));
  });
  it('adds student-specific fixes', () => {
    const r = analyze('Education\nBS CS, Expected May 2027\nSkills\nPython', SAMPLE_JOBS[0].text, { now: NOW });
    const ids = r.suggestions.map((s) => s.id);
    expect(ids).toEqual(expect.arrayContaining(['student-projects', 'student-internship', 'student-activities']));
  });
});

describe('AI reality check (opt-in)', () => {
  it('redacts email and phone', () => {
    expect(redactContact('a.b@x.com | +1 555 013 2290')).toBe('[email] | [phone]');
  });
  it('sends one grounded, structured request and parses the answer', async () => {
    const answer = {
      reality: 'ok',
      hireable_now: 'stretch',
      strengths: ['React'],
      gaps_today: [],
      future_skills: [],
      ninety_day_plan: [],
      project_ideas: [],
      bullet_rewrites: [],
    };
    let seen: { url: string; body: Record<string, any>; headers: Headers } | null = null;
    const fakeFetch = (async (url: string, init: RequestInit) => {
      seen = { url: String(url), body: JSON.parse(String(init.body)), headers: new Headers(init.headers) };
      return new Response(
        JSON.stringify({
          id: 'msg_1',
          type: 'message',
          role: 'assistant',
          model: 'claude-opus-5-5',
          content: [{ type: 'text', text: JSON.stringify(answer) }],
          stop_reason: 'end_turn',
          stop_sequence: null,
          usage: { input_tokens: 1, output_tokens: 1 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }) as unknown as typeof fetch;
    const jd = SAMPLE_JOBS[0].text;
    const analysis = analyze(SAMPLE_RESUME, jd, { now: NOW });
    const out = await runAiReality({
      apiKey: 'sk-ant-test',
      resume: SAMPLE_RESUME,
      jd,
      analysis,
      reality: realityCheck(SAMPLE_RESUME, jd, analysis.score),
      redact: true,
      fetch: fakeFetch,
    });
    expect(out.hireable_now).toBe('stretch');
    expect(seen!.url).toContain('/v1/messages');
    expect(seen!.body.model).toBe('claude-opus-5-5');
    expect(seen!.body.output_config.format.type).toBe('json_schema');
    expect(seen!.body.system).toContain('World Economic Forum');
    const sent = JSON.stringify(seen!.body.messages);
    expect(sent).not.toContain('alex.rivera@example.com');
    expect(sent).toContain('[email]');
    expect(`${seen!.headers.get('x-api-key')} ${seen!.headers.get('authorization')}`).toContain('sk-ant-test');
    expect(seen!.headers.get('anthropic-dangerous-direct-browser-access')).toBe('true');
  });
});

describe('edge cases', () => {
  it('gives no free points when the job post has nothing to match', () => {
    const r = analyze('Jane Doe\nPython developer', 'Hello there, thanks for reading this note today.');
    expect(r.areas.find((a) => a.area === 'skills')!.score).toBe(0);
    expect(r.areas.find((a) => a.area === 'keywords')!.score).toBe(0);
    expect(r.score).toBeLessThan(40);
  });

  it('reads a bare "5+ years" as a requirement', () => {
    expect(requiredYears('Senior Engineer\nRequired: C++, 5+ years')).toBe(5);
  });

  it('knows .NET without matching ASP.NET twice', () => {
    expect(extractSkills('We use .NET and C# daily').map((s) => s.name)).toContain('.NET');
    expect(extractSkills('Build APIs in ASP.NET Core').map((s) => s.name)).toContain('.NET');
  });
});
