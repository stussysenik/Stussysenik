// Scoreboard aggregation and formatting (SPEC §12): per-layer, per-role rates, a
// delta versus the committed baseline, and the reliability targets. Pure over its
// inputs — the CLI owns all I/O.

// Reliability targets that define "the v1 hill climbed" (SPEC §12).
export const TARGETS = { parse: 0.98, solve: 0.95, lint: 0.85 } as const;

export interface PromptScore {
  readonly id: string;
  readonly group: string;
  readonly parse: boolean;
  readonly solve: boolean;
  readonly lint: boolean;
}

export interface Rates {
  readonly parse: number;
  readonly solve: number;
  readonly lint: number;
}

export interface GroupRates extends Rates {
  readonly group: string;
  readonly n: number;
}

export interface Report {
  readonly provider: string;
  readonly count: number;
  readonly overall: Rates;
  readonly byGroup: readonly GroupRates[];
}

function rate(scores: readonly PromptScore[], pick: (s: PromptScore) => boolean): number {
  return scores.length === 0 ? 0 : scores.filter(pick).length / scores.length;
}

function rates(scores: readonly PromptScore[]): Rates {
  return { parse: rate(scores, (s) => s.parse), solve: rate(scores, (s) => s.solve), lint: rate(scores, (s) => s.lint) };
}

export function aggregate(provider: string, scores: readonly PromptScore[]): Report {
  const groups = [...new Set(scores.map((s) => s.group))].toSorted();
  const byGroup = groups.map((group) => {
    const g = scores.filter((s) => s.group === group);
    const r = rates(g);
    return { group, n: g.length, parse: r.parse, solve: r.solve, lint: r.lint };
  });
  return { provider, count: scores.length, overall: rates(scores), byGroup };
}

export function meetsTargets(overall: Rates): { parse: boolean; solve: boolean; lint: boolean; all: boolean } {
  const parse = overall.parse >= TARGETS.parse;
  const solve = overall.solve >= TARGETS.solve;
  const lint = overall.lint >= TARGETS.lint;
  return { parse, solve, lint, all: parse && solve && lint };
}

// ─── Formatting ──────────────────────────────────────────────────────────────

const pct = (n: number): string => `${(n * 100).toFixed(1)}%`;
const mark = (ok: boolean): string => (ok ? 'PASS' : 'FAIL');
const pad = (s: string, w: number): string => s.padEnd(w);
const padL = (s: string, w: number): string => s.padStart(w);

function delta(cur: number, base: number | undefined): string {
  if (base === undefined) return padL('—', 8);
  const d = (cur - base) * 100;
  const sign = d > 0 ? '+' : d < 0 ? '' : '±';
  return padL(`${sign}${d.toFixed(1)}`, 8);
}

function row(label: string, r: Rates, base?: Rates): string {
  const cells = [
    `${pct(r.parse)}${base ? ` (${delta(r.parse, base.parse).trim()})` : ''}`,
    `${pct(r.solve)}${base ? ` (${delta(r.solve, base.solve).trim()})` : ''}`,
    `${pct(r.lint)}${base ? ` (${delta(r.lint, base.lint).trim()})` : ''}`,
  ];
  return `  ${pad(label, 16)}${padL(cells[0] ?? '', 20)}${padL(cells[1] ?? '', 20)}${padL(cells[2] ?? '', 20)}`;
}

export interface BaselineFile {
  readonly provider: string;
  readonly overall: Rates;
  readonly byGroup: readonly GroupRates[];
}

export function formatReport(report: Report, baseline?: BaselineFile): string {
  const baseByGroup = new Map((baseline?.byGroup ?? []).map((g) => [g.group, g]));
  const lines: string[] = [];
  lines.push('');
  lines.push(`  make-anything eval — provider: ${report.provider} — ${report.count} prompts`);
  if (baseline) lines.push(`  (delta vs committed baseline, provider: ${baseline.provider})`);
  lines.push('');
  lines.push(`  ${pad('Group', 16)}${padL('Parse', 20)}${padL('Solve', 20)}${padL('Lints', 20)}`);
  lines.push(`  ${'─'.repeat(76)}`);
  for (const g of report.byGroup) lines.push(row(`${g.group} (${g.n})`, g, baseByGroup.get(g.group)));
  lines.push(`  ${'─'.repeat(76)}`);
  lines.push(row('OVERALL', report.overall, baseline?.overall));
  lines.push('');

  const t = meetsTargets(report.overall);
  lines.push('  Reliability targets:');
  lines.push(`    parse ≥ ${pct(TARGETS.parse)}   ${pct(report.overall.parse)}   ${mark(t.parse)}`);
  lines.push(`    solve ≥ ${pct(TARGETS.solve)}   ${pct(report.overall.solve)}   ${mark(t.solve)}`);
  lines.push(`    lints ≥ ${pct(TARGETS.lint)}   ${pct(report.overall.lint)}   ${mark(t.lint)}`);
  lines.push('');
  return lines.join('\n');
}
