import { useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import { analyze, realityCheck, type AnalysisResult, type RealityCheckResult } from './engine';
import { PillNav } from './components/PillNav';
import { HalftoneShader } from './components/HalftoneShader';
import { DotMatrixTicker } from './components/DotMatrixTicker';
import { MetroLine } from './components/MetroLine';
import { ScriptedChat } from './components/ScriptedChat';
import { ReactiveGrid } from './components/ReactiveGrid';
import { useCursorLabel } from './components/LabelCursor';
import { Analyzer } from './sections/Analyzer';
import { Results } from './sections/Results';
import { RealityCheck } from './sections/RealityCheck';
import { FAQ, STATIONS, TICKER } from './data/copy';

export const REPO_URL = 'https://github.com/MusukulaSriCharanReddy/resume-radar';

function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden>
        <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="2" opacity=".35" />
        <circle cx="16" cy="16" r="7" fill="none" stroke="currentColor" strokeWidth="2" opacity=".6" />
        <path d="M16 16 L25 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="16" cy="16" r="2.5" fill="currentColor" />
      </svg>
      <span>Resume Radar</span>
    </span>
  );
}

export default function App() {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [reality, setReality] = useState<RealityCheckResult | null>(null);
  const [inputs, setInputs] = useState({ resume: '', jd: '' });
  const [jobTitle, setJobTitle] = useState<string>();
  const cursor = useCursorLabel();

  const run = useCallback((resume: string, jd: string, title?: string) => {
    const a = analyze(resume, jd);
    setResult(a);
    setReality(realityCheck(resume, jd, a.score));
    setInputs({ resume, jd });
    setJobTitle(title);
    requestAnimationFrame(() => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' }));
  }, []);

  return (
    <>
      <PillNav
        logo={<Logo />}
        items={[
          { label: 'Scan', href: '#analyze' },
          { label: 'Reality check', href: '#reality' },
          { label: 'How it works', href: '#how' },
          { label: 'FAQ', href: '#faq' },
          { label: 'Contribute', href: '#contribute' },
          { label: 'GitHub', href: REPO_URL, external: true },
        ]}
      />

      <main id="top">
        <section className="hero">
          <HalftoneShader className="hero-shader" />
          <div className="hero-inner">
            <motion.span className="eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              For students and new grads · Free · Open source
            </motion.span>
            <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
              See your resume the way
              <br />
              <span className="hl">the job post does.</span>
            </motion.h1>
            <motion.p className="lede" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16, duration: 0.7 }}>
              Resume Radar scores your resume against any job post, shows what is missing, and gives you ranked fixes. Then it gives you a
              reality check: the skills your field will need over the next few years, backed by real job-market research. Your resume never
              leaves your device.
            </motion.p>
            <motion.div className="hero-ctas" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }}>
              <a className="btn-primary" href="#analyze" {...cursor('start')}>
                Scan my resume
              </a>
              <a className="btn-line" href={REPO_URL} target="_blank" rel="noreferrer" {...cursor('star ★')}>
                ★ Star on GitHub
              </a>
            </motion.div>
          </div>
          <div className="hero-stats" aria-hidden>
            <div>
              <b>0</b>
              <span>bytes uploaded</span>
            </div>
            <div>
              <b>110+</b>
              <span>skills recognised</span>
            </div>
            <div>
              <b>6</b>
              <span>cited research sources</span>
            </div>
          </div>
        </section>

        <DotMatrixTicker messages={TICKER} />

        <Analyzer onAnalyze={run} />

        {result && <Results result={result} reality={reality} jobTitle={jobTitle} onReset={() => document.getElementById('analyze')?.scrollIntoView({ behavior: 'smooth' })} />}

        {result && reality ? (
          <RealityCheck analysis={result} reality={reality} resume={inputs.resume} jd={inputs.jd} />
        ) : (
          <section className="reality reality-teaser" id="reality">
            <div className="section-head">
              <span className="eyebrow">03 · Reality check</span>
              <h2>
                Matching today is half of it.
                <br />
                <em>Are you ready for what’s next?</em>
              </h2>
              <p className="muted">
                Run a scan and Radar also checks your resume against the skills that WEF, BLS, NACE, LinkedIn and Stack Overflow research say
                are rising as AI changes work, with free resources to start learning each one.
              </p>
            </div>
          </section>
        )}

        <section className="how" id="how">
          <div className="section-head">
            <span className="eyebrow">04 · The line</span>
            <h2>
              Six stops from upload
              <br />
              <em>to a better resume.</em>
            </h2>
            <p className="muted">
              No black box. Every number comes from rules you can read in <code>src/engine</code>, and change.
            </p>
          </div>
          <MetroLine stations={STATIONS} />
        </section>

        <section className="faq" id="faq">
          <div className="section-head">
            <span className="eyebrow">05 · Ask</span>
            <h2>
              Questions people
              <br />
              <em>actually ask.</em>
            </h2>
          </div>
          <ScriptedChat items={FAQ} greeting="Hey! I'm Radar. Tap a question and I'll answer it straight away." />
        </section>

        <section className="contribute" id="contribute">
          <ReactiveGrid className="contribute-grid" />
          <div className="contribute-inner">
            <span className="eyebrow">06 · Build it with us</span>
            <h2>
              Open source,
              <br />
              <em>built by students for students.</em>
            </h2>
            <p>
              Add a skill to the dictionary, improve the scoring, translate the UI, or design a new section. Good first issues are
              labelled and every pull request gets a friendly review.
            </p>
            <div className="hero-ctas">
              <a className="btn-primary" href={`${REPO_URL}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noreferrer" {...cursor('read')}>
                Contributing guide
              </a>
              <a className="btn-line" href={`${REPO_URL}/issues?q=is%3Aopen+label%3A%22good+first+issue%22`} target="_blank" rel="noreferrer" {...cursor('pick one')}>
                Good first issues
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <Logo />
        <span>MIT licensed. Your data never leaves your browser.</span>
        <a href={REPO_URL} target="_blank" rel="noreferrer">
          Source on GitHub ↗
        </a>
      </footer>
    </>
  );
}
