import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { AnalysisResult, RealityCheckResult } from '../engine';
import { sourceById, STUDENT_FACTS } from '../data/outlook';
import { useCursorLabel } from '../components/LabelCursor';
import type { AiReality } from '../lib/aiReality';
import { AI_MODEL } from '../lib/aiModel';

const KEY_STORE = 'resume-radar:anthropic-key';

function Cite({ id }: { id: string }) {
  const s = sourceById(id);
  if (!s) return null;
  return (
    <a className="cite" href={s.url} target="_blank" rel="noreferrer" title={`${s.publisher}: ${s.title}`}>
      {s.publisher.replace('U.S. Bureau of Labor Statistics', 'BLS').replace('National Association of Colleges and Employers', 'NACE').replace('World Economic Forum', 'WEF')} {s.year}
    </a>
  );
}

const QUAD_LABEL: Record<RealityCheckResult['quadrant'], string> = {
  'future-ready': 'Future-ready',
  'strong-today': 'Strong today',
  building: 'Building up',
  early: 'Early days',
};

interface Props {
  analysis: AnalysisResult;
  reality: RealityCheckResult;
  resume: string;
  jd: string;
}

export function RealityCheck({ analysis, reality, resume, jd }: Props) {
  const cursor = useCursorLabel();
  const { role } = reality;

  return (
    <section className="reality" id="reality">
      <div className="section-head">
        <span className="eyebrow">03 · Reality check</span>
        <h2>
          Matching today is half of it.
          <br />
          <em>Are you ready for what’s next?</em>
        </h2>
        <p className="muted">
          Jobs are changing fast as AI spreads. Here is how your resume lines up with the skills that public job-market research says are
          rising, with a source on every number.
        </p>
      </div>

      <div className="rc-top">
        <motion.div className="card rc-verdict" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <div className="rc-meters">
            <div>
              <span className="mono muted">Match today</span>
              <b>{analysis.score}</b>
            </div>
            <div>
              <span className="mono muted">Future skills</span>
              <b>{reality.readiness}</b>
            </div>
            <span className={`rc-quad q-${reality.quadrant}`}>{QUAD_LABEL[reality.quadrant]}</span>
          </div>
          <h3>{reality.headline}</h3>
          <p>{reality.summary}</p>
          {analysis.student.isStudent && (
            <p className="rc-student">
              <span className="sev sev-low">Student mode</span> We spotted {analysis.student.signals.join(', ')}, so projects and internships count
              toward experience and you get student-specific fixes.
            </p>
          )}
        </motion.div>

        <motion.div
          className="card rc-role"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.08 }}
        >
          <span className="mono muted">Field outlook</span>
          <h3>{role ? role.name : 'Role not recognised'}</h3>
          {role?.growth ? (
            <div className="rc-growth">
              <b>+{role.growth.percent}%</b>
              <span>
                projected job growth for {role.growth.label.toLowerCase()}, {role.growth.period} <Cite id={role.growth.source} />
              </span>
            </div>
          ) : null}
          {role?.medianPay && (
            <p className="rc-pay">
              Median pay ${role.medianPay.usd.toLocaleString('en-US')} ({role.medianPay.year}) <Cite id={role.medianPay.source} />
            </p>
          )}
          {role && (
            <p className="rc-ainote">
              <span className="mono">AI impact</span> {role.aiNote.fact} <Cite id={role.aiNote.source} />
            </p>
          )}
          {!role && <p className="muted">Add a job title as the first line of the job post to see the outlook for that field.</p>}
          {role && reality.nextSkills.length > 0 && (
            <>
              <span className="mono muted">Skills to build next for this field</span>
              <div className="tags">
                {reality.nextSkills.map((n) => (
                  <span key={n.name} className={`tag small ${n.have ? 'ok' : 'miss pref'}`}>
                    {n.have ? '✓' : '+'} {n.name}
                  </span>
                ))}
              </div>
            </>
          )}
          <p className="legend">US figures from BLS; global trends from WEF.</p>
        </motion.div>
      </div>

      <div className="rc-grid">
        {reality.futureSkills.map((f, i) => (
          <motion.article
            key={f.skill.id}
            className={`card fs ${f.shownBy.length ? 'is-shown' : 'is-gap'}`}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ delay: (i % 4) * 0.05 }}
          >
            <div className="fs-top">
              <span className={`fs-status ${f.shownBy.length ? 'ok' : 'gap'}`}>{f.shownBy.length ? '✓ On your resume' : '○ Not shown yet'}</span>
              {f.priority && <span className="fs-priority mono">Key for this field</span>}
            </div>
            <h4>{f.skill.name}</h4>
            <p>{f.skill.why}</p>
            <ul className="fs-evidence">
              {f.skill.evidence.map((e) => (
                <li key={e.fact}>
                  {e.fact} <Cite id={e.source} />
                </li>
              ))}
            </ul>
            {f.shownBy.length ? (
              <p className="fs-shown mono">Found: {f.shownBy.join(', ')}</p>
            ) : (
              <>
                <p className="fs-step">
                  <b>Start this week:</b> {f.skill.firstStep}
                </p>
                <div className="fs-learn">
                  {f.skill.learn.map((l) => (
                    <a key={l.url} href={l.url} target="_blank" rel="noreferrer" {...cursor('learn ↗')}>
                      {l.label} ↗
                    </a>
                  ))}
                </div>
              </>
            )}
          </motion.article>
        ))}
      </div>

      {analysis.student.isStudent && (
        <div className="card rc-facts">
          <h3>Good to know as a student</h3>
          <ul>
            {STUDENT_FACTS.map((f) => (
              <li key={f.fact}>
                {f.fact} <Cite id={f.source} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <AiPanel analysis={analysis} reality={reality} resume={resume} jd={jd} />

      <details className="rc-sources">
        <summary>Sources used in this reality check ({reality.sources.length})</summary>
        <ul>
          {reality.sources.map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.publisher}, <i>{s.title}</i> ({s.year})
              </a>{' '}
              <span className="muted">checked {s.checked}</span>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Optional AI reality check                                           */
/* ------------------------------------------------------------------ */

function AiPanel({ analysis, reality, resume, jd }: Props) {
  const cursor = useCursorLabel();
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(() => sessionStorage.getItem(KEY_STORE) ?? localStorage.getItem(KEY_STORE) ?? '');
  const [remember, setRemember] = useState(() => !!localStorage.getItem(KEY_STORE));
  const [consent, setConsent] = useState(false);
  const [redact, setRedact] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<AiReality | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const run = async () => {
    setError(null);
    setBusy(true);
    setAnswer(null);
    sessionStorage.setItem(KEY_STORE, key);
    if (remember) localStorage.setItem(KEY_STORE, key);
    else localStorage.removeItem(KEY_STORE);
    abort.current = new AbortController();
    // Load the SDK only when the user actually runs the AI coach.
    const ai = await import('../lib/aiReality');
    try {
      setAnswer(await ai.runAiReality({ apiKey: key.trim(), resume, jd, analysis, reality, redact, signal: abort.current.signal }));
    } catch (e) {
      if (!abort.current.signal.aborted) setError(ai.explainAiError(e));
    } finally {
      setBusy(false);
    }
  };

  const forget = () => {
    sessionStorage.removeItem(KEY_STORE);
    localStorage.removeItem(KEY_STORE);
    setKey('');
    setRemember(false);
  };

  const ready = key.trim().startsWith('sk-') && consent && !busy;

  return (
    <div className="card ai">
      <div className="ai-head">
        <div>
          <span className="eyebrow">Optional · AI</span>
          <h3>Want a deeper, personal reality check?</h3>
          <p className="muted">
            An AI coach reads your resume and this job post, then gives an honest take: what to fix now, which future skills to build, a 90-day
            plan and project ideas. It uses the same cited data as above. Off by default.
          </p>
        </div>
        {!open && (
          <button type="button" className="btn-line" onClick={() => setOpen(true)} {...cursor('set up')}>
            Set it up
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div className="ai-form" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <ol className="ai-how">
              <li>
                Get an API key from the{' '}
                <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">
                  Claude Console
                </a>
                . You pay the API provider directly; a check usually costs a few cents.
              </li>
              <li>Paste it below. It stays in this browser tab and is sent only to the API, never to us. There is no Resume Radar server.</li>
            </ol>
            <label className="ai-field">
              <span className="mono">API key</span>
              <input
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder="sk-ant-…"
                value={key}
                onChange={(e) => setKey(e.target.value)}
              />
            </label>
            <label className="ai-check">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember the key on this device
            </label>
            <label className="ai-check">
              <input type="checkbox" checked={redact} onChange={(e) => setRedact(e.target.checked)} /> Hide my email and phone number before sending
            </label>
            <label className="ai-check consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> I agree to send my resume text and this job
              post to Anthropic’s API ({AI_MODEL}) using my key.
            </label>
            <div className="ai-actions">
              <button type="button" className="scan-btn small" disabled={!ready} onClick={run} {...cursor(ready ? 'ask AI' : 'tick consent')}>
                {busy ? 'Thinking… (up to a minute)' : 'Run AI reality check'}
              </button>
              {busy && (
                <button type="button" className="ghost" onClick={() => abort.current?.abort()}>
                  Cancel
                </button>
              )}
              {key && !busy && (
                <button type="button" className="ghost" onClick={forget}>
                  Forget key
                </button>
              )}
            </div>
            {error && <p className="pane-error">{error}</p>}
          </motion.div>
        )}
      </AnimatePresence>

      {answer && <AiAnswer a={answer} />}
    </div>
  );
}

const HIRE: Record<AiReality['hireable_now'], string> = {
  yes: 'Ready to apply',
  stretch: 'A stretch, but worth applying',
  not_yet: 'Not yet: build first',
};

function AiAnswer({ a }: { a: AiReality }) {
  return (
    <motion.div className="ai-answer" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <div className="ai-verdict">
        <span className={`rc-quad q-${a.hireable_now === 'yes' ? 'future-ready' : a.hireable_now === 'stretch' ? 'building' : 'early'}`}>
          {HIRE[a.hireable_now] ?? a.hireable_now}
        </span>
        <p>{a.reality}</p>
      </div>
      <div className="ai-cols">
        <div>
          <h4>Strengths</h4>
          <ul>
            {a.strengths.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Fix for this job</h4>
          <ul>
            {a.gaps_today.map((g) => (
              <li key={g.skill}>
                <b>{g.skill}.</b> {g.why} <i>{g.fix}</i>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <h4>Skills for the next few years</h4>
      <div className="ai-future">
        {a.future_skills.map((f) => (
          <div key={f.skill} className="ai-fs">
            <b>{f.skill}</b>
            <p>{f.why}</p>
            <p className="fs-step">
              <b>First step:</b> {f.first_step}
            </p>
            <span>
              {f.source_ids.filter((id) => sourceById(id)).map((id) => (
                <Cite key={id} id={id} />
              ))}
            </span>
          </div>
        ))}
      </div>
      <h4>Your 90-day plan</h4>
      <ol className="ai-plan">
        {a.ninety_day_plan.map((p) => (
          <li key={p.weeks}>
            <span className="mono">{p.weeks}</span>
            <b>{p.focus}</b>
            <span>{p.outcome}</span>
          </li>
        ))}
      </ol>
      <div className="ai-cols">
        <div>
          <h4>Project ideas</h4>
          <ul>
            {a.project_ideas.map((p) => (
              <li key={p.title}>
                <b>{p.title}.</b> {p.description} <span className="mono muted">{p.skills.join(' · ')}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Bullet rewrites</h4>
          <ul className="fix-examples">
            {a.bullet_rewrites.map((b) => (
              <li key={b.before}>
                <s className="muted">{b.before}</s>
                <br />→ {b.after}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="legend">AI answers can be wrong. Check facts against the linked sources and never add a skill you don’t have.</p>
    </motion.div>
  );
}
