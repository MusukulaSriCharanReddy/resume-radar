import { useState } from 'react';
import { motion } from 'framer-motion';
import type { AnalysisResult, RealityCheckResult, Suggestion } from '../engine';
import { RadarChart, ScoreDial } from '../components/ScoreViz';
import { StackingCards } from '../components/StackingCards';
import { useCursorLabel } from '../components/LabelCursor';
import { toMarkdown } from '../lib/report';

const SEV_LABEL = { high: 'Fix first', medium: 'Worth fixing', low: 'Polish' } as const;

export function Results({
  result,
  reality,
  jobTitle,
  onReset,
}: {
  result: AnalysisResult;
  reality?: RealityCheckResult | null;
  jobTitle?: string;
  onReset: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const cursor = useCursorLabel();
  const matched = result.skills.filter((s) => s.resumeCount > 0);
  const missing = result.skills.filter((s) => s.resumeCount === 0);

  const copy = async () => {
    await navigator.clipboard.writeText(toMarkdown(result, jobTitle, reality));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const download = () => {
    const blob = new Blob([toMarkdown(result, jobTitle, reality)], { type: 'text/markdown' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'resume-radar-report.md';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <section className="results" id="results">
      <div className="section-head">
        <span className="eyebrow">02 · Readout</span>
        <h2>{jobTitle ? <>Your fit for <em>{jobTitle}</em></> : 'Your readout'}</h2>
      </div>

      <div className="readout">
        <motion.div className="card dial-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
          <ScoreDial score={result.score} verdict={result.verdict} />
          <div className="readout-actions">
            <button type="button" className="ghost" onClick={copy} {...cursor('copy')}>
              {copied ? 'Copied ✓' : 'Copy report'}
            </button>
            <button type="button" className="ghost" onClick={download} {...cursor('save .md')}>
              Download
            </button>
            <button type="button" className="ghost" onClick={onReset} {...cursor('edit')}>
              Edit &amp; rescan
            </button>
          </div>
        </motion.div>

        <motion.div className="card radar-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
          <RadarChart areas={result.areas} />
          <ul className="areas">
            {result.areas.map((a) => (
              <li key={a.area}>
                <div className="area-top">
                  <span>{a.label}</span>
                  <span className="mono">
                    {a.score}/{a.max}
                  </span>
                </div>
                <div className="area-bar">
                  <motion.i
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: a.score / a.max }}
                    transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
                  />
                </div>
                <span className="area-note">{a.note}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.div className="card skills-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}>
          <h3>Skills the job asks for</h3>
          {result.skills.length === 0 && <p className="muted">No skills from our dictionary showed up in this job post.</p>}
          <div className="tags">
            {matched.map((s) => (
              <span key={s.name} className="tag ok" title={`Mentioned ${s.resumeCount}× in your resume`}>
                ✓ {s.name}
              </span>
            ))}
            {missing.map((s) => (
              <span key={s.name} className={`tag miss${s.importance === 'preferred' ? ' pref' : ''}`} title={s.importance}>
                {s.importance === 'preferred' ? '◇' : '✕'} {s.name}
              </span>
            ))}
          </div>
          <h3>Key terms from the post</h3>
          <div className="tags">
            {result.keywords.map((k) => (
              <span key={k.term} className={`tag ${k.found ? 'ok' : 'miss'} small`}>
                {k.found ? '✓' : '✕'} {k.term}
              </span>
            ))}
          </div>
          <p className="legend">
            <span>✓ found</span> <span>✕ required, missing</span> <span>◇ nice to have</span>
          </p>
        </motion.div>
      </div>

      <div className="fixes">
        <div className="fixes-head">
          <h3>
            {result.suggestions.length} fixes, most important first
          </h3>
          <p className="muted">Scroll: each card stacks onto the last.</p>
        </div>
        {result.suggestions.length === 0 ? (
          <p className="card">Nothing to fix. That is a sharp, well-tailored resume.</p>
        ) : (
          <StackingCards<Suggestion>
            items={result.suggestions}
            getKey={(s) => s.id}
            render={(s, i) => (
              <article className={`fix sev-${s.severity}`}>
                <div className="fix-top">
                  <span className="fix-num mono">{String(i + 1).padStart(2, '0')}</span>
                  <span className={`sev sev-${s.severity}`}>{SEV_LABEL[s.severity]}</span>
                  <span className="fix-area mono">{s.area}</span>
                </div>
                <h4>{s.title}</h4>
                <p>{s.detail}</p>
                {s.examples && s.examples.length > 0 && (
                  <ul className={s.examples.every((e) => e.split(' ').length <= 3) ? 'fix-chips' : 'fix-examples'}>
                    {s.examples.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                )}
              </article>
            )}
          />
        )}
      </div>
    </section>
  );
}
