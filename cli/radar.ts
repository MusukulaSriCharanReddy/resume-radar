#!/usr/bin/env node
/**
 * Resume Radar from the terminal.
 *
 *   npm run cli -- path/to/resume.txt path/to/job.txt [--json]
 *
 * Plain text or Markdown input. For PDFs, use the web app (or paste the text).
 */
import { readFileSync } from 'node:fs';
import { analyze, realityCheck } from '../src/engine/index.ts';

const args = process.argv.slice(2);
const json = args.includes('--json');
const files = args.filter((a) => !a.startsWith('--'));

if (files.length !== 2 || args.includes('--help')) {
  console.log('Usage: npm run cli -- <resume.txt> <job.txt> [--json]');
  process.exit(files.length === 2 ? 0 : 1);
}

const [resume, job] = files.map((f) => {
  try {
    const text = readFileSync(f, 'utf8');
    if (!text.trim()) throw new Error('the file is empty');
    return text;
  } catch (err) {
    const reason = (err as NodeJS.ErrnoException).code === 'ENOENT' ? 'file not found' : (err as Error).message;
    console.error(`Could not read ${f}: ${reason}`);
    process.exit(1);
  }
});
const r = analyze(resume, job);
const rc = realityCheck(resume, job, r.score);

if (json) {
  console.log(JSON.stringify({ ...r, realityCheck: rc }, null, 2));
  process.exit(0);
}

const tty = process.stdout.isTTY;
const c = (code: number) => (s: string | number) => (tty ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const bold = c(1), dim = c(2), red = c(31), green = c(32), yellow = c(33), cyan = c(36);
const colorFor = (score: number) => (score >= 65 ? green : score >= 45 ? yellow : red);
const bar = (v: number, max: number, w = 20) => '█'.repeat(Math.round((v / max) * w)).padEnd(w, '░');

console.log(`\n  ${bold('RESUME RADAR')}  ${colorFor(r.score)(bold(`${r.score}/100`))}  ${dim(r.verdict)}\n`);
for (const a of r.areas) {
  console.log(`  ${a.label.padEnd(18)} ${cyan(bar(a.score, a.max))} ${String(a.score).padStart(4)}/${a.max}  ${dim(a.note)}`);
}
const matched = r.skills.filter((s) => s.resumeCount > 0).map((s) => s.name);
const missing = r.skills.filter((s) => s.resumeCount === 0).map((s) => `${s.name}${s.importance === 'preferred' ? '*' : ''}`);
console.log(`\n  ${green('✓ matched')}  ${matched.join(', ') || dim('none')}`);
console.log(`  ${red('✗ missing')}  ${missing.join(', ') || dim('none')}  ${dim('(* = nice to have)')}\n`);
for (const s of r.suggestions) {
  const tag = s.severity === 'high' ? red('HIGH') : s.severity === 'medium' ? yellow('MED ') : dim('LOW ');
  console.log(`  ${tag}  ${bold(s.title)}`);
  console.log(`        ${dim(s.detail)}`);
  const ex = s.examples ?? [];
  if (ex.length && ex.every((e) => e.split(' ').length <= 3)) console.log(`        → ${ex.join(', ')}`);
  else for (const e of ex) console.log(`        → ${e}`);
}

console.log(`\n  ${bold('REALITY CHECK')}  future skills ${colorFor(rc.readiness)(bold(`${rc.readiness}/100`))}  ${dim(rc.role?.name ?? 'role not recognised')}`);
console.log(`  ${rc.headline}`);
if (rc.role?.growth) console.log(dim(`  ${rc.role.growth.label}: +${rc.role.growth.percent}% projected jobs ${rc.role.growth.period} (BLS)`));
for (const f of rc.futureSkills) {
  const mark = f.shownBy.length ? green('✓') : yellow('○');
  console.log(`  ${mark} ${f.skill.name}${f.priority ? dim(' (key for this field)') : ''}`);
  if (!f.shownBy.length) console.log(dim(`      start: ${f.skill.firstStep}`));
}
console.log(dim(`\n  Sources: ${rc.sources.map((s) => `${s.title} (${s.year})`).join("; ")}`));
if (r.student.isStudent) console.log(dim(`  Student mode on (${r.student.signals.join(', ')})`));
console.log('');
