import type { AnalysisResult, RealityCheckResult } from '../engine';

/** A Markdown version of the analysis, for copying or downloading. */
export function toMarkdown(r: AnalysisResult, jobTitle?: string, reality?: RealityCheckResult | null): string {
  const lines: string[] = [];
  lines.push(`# Resume Radar report${jobTitle ? `: ${jobTitle}` : ''}`, '');
  lines.push(`**Match score: ${r.score}/100** (${r.verdict})`, '');
  lines.push('| Area | Score | Note |', '| --- | --- | --- |');
  for (const a of r.areas) lines.push(`| ${a.label} | ${a.score}/${a.max} | ${a.note} |`);
  const matched = r.skills.filter((s) => s.resumeCount > 0).map((s) => s.name);
  const missing = r.skills.filter((s) => s.resumeCount === 0).map((s) => (s.importance === 'preferred' ? `${s.name} (nice to have)` : s.name));
  lines.push('', `**Matched skills:** ${matched.join(', ') || 'none'}`);
  lines.push(`**Missing skills:** ${missing.join(', ') || 'none'}`, '');
  lines.push('## Fixes', '');
  r.suggestions.forEach((s, i) => {
    lines.push(`${i + 1}. **[${s.severity.toUpperCase()}] ${s.title}**. ${s.detail}`);
    for (const e of s.examples ?? []) lines.push(`   - ${e}`);
  });
  if (reality) {
    lines.push('', '## Reality check', '', `**Future skills: ${reality.readiness}/100.** ${reality.headline} ${reality.summary}`, '');
    if (reality.role?.growth) {
      lines.push(`- Field: ${reality.role.name}. ${reality.role.growth.label} jobs projected +${reality.role.growth.percent}% (${reality.role.growth.period}, BLS).`);
    }
    for (const f of reality.futureSkills) {
      lines.push(`- ${f.shownBy.length ? '✓' : '○'} **${f.skill.name}**${f.shownBy.length ? '' : `: ${f.skill.firstStep}`}`);
    }
    lines.push('', 'Sources: ' + reality.sources.map((s) => `[${s.publisher} ${s.year}](${s.url})`).join(', '));
  }
  lines.push('', '_Made with Resume Radar, a free and open source tool that runs in your browser._');
  return lines.join('\n');
}
