#!/usr/bin/env -S npx tsx
// The eval CLI (SPEC §12). `pnpm eval` runs the golden set through a provider,
// scores each generation across layers 1–3, and prints a per-role scoreboard with
// a delta against the committed baseline and the reliability targets.
//
//   pnpm eval                        mock provider (exemplar-backed), read-only
//   pnpm eval -- --live              live Cerebras model (requires CEREBRAS_API_KEY)
//   pnpm eval -- --judge             note layer 4 (vision judge, stubbed in v1)
//   pnpm eval -- --update-baseline   overwrite baseline.json with this run
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { docSchema } from '@makeanything/dsl';
import type { Doc } from '@makeanything/dsl';
import { loadGolden } from './golden.ts';
import { layer1Parse, layer2Solve, layer3Lints } from './layers.ts';
import { composeMockDoc } from './mock.ts';
import { aggregate, formatReport, meetsTargets } from './scoreboard.ts';
import type { BaselineFile, PromptScore } from './scoreboard.ts';

const BASELINE_PATH = fileURLToPath(new URL('../baseline.json', import.meta.url));

interface Flags {
  readonly live: boolean;
  readonly judge: boolean;
  readonly updateBaseline: boolean;
}

function parseFlags(argv: readonly string[]): Flags {
  const has = (f: string): boolean => argv.includes(f);
  return { live: has('--live'), judge: has('--judge'), updateBaseline: has('--update-baseline') };
}

function loadBaseline(): BaselineFile | undefined {
  if (!existsSync(BASELINE_PATH)) return undefined;
  return JSON.parse(readFileSync(BASELINE_PATH, 'utf8')) as BaselineFile;
}

async function generate(prompt: string, live: boolean, apiKey: string | undefined): Promise<unknown> {
  if (live) {
    const { generateLive } = await import('./live.ts');
    return generateLive(prompt, apiKey ?? '');
  }
  return composeMockDoc(prompt);
}

function scoreOne(raw: unknown): { parse: boolean; solve: boolean; lint: boolean } {
  const parsed = docSchema.safeParse(raw);
  const doc: Doc | null = parsed.success ? parsed.data : null;
  if (!layer1Parse(doc).ok || doc === null) return { parse: false, solve: false, lint: false };
  return { parse: true, solve: layer2Solve(doc).ok, lint: layer3Lints(doc).ok };
}

async function main(): Promise<void> {
  const flags = parseFlags(process.argv.slice(2));
  const apiKey = process.env.CEREBRAS_API_KEY?.trim() || undefined;

  if (flags.live && apiKey === undefined) {
    console.error('  --live requires CEREBRAS_API_KEY; falling back to the mock provider.\n');
  }
  const live = flags.live && apiKey !== undefined;
  const provider = live ? 'live' : 'mock';

  const golden = loadGolden();
  const scores: PromptScore[] = [];
  for (const g of golden) {
    // Sequential by design: the live provider must respect model rate limits.
    // eslint-disable-next-line no-await-in-loop
    const raw = await generate(g.prompt, live, apiKey);
    scores.push({ id: g.id, group: g.group, ...scoreOne(raw) });
  }

  const report = aggregate(provider, scores);
  console.log(formatReport(report, loadBaseline()));

  if (flags.judge) {
    console.log('  Layer 4 (vision judge): stubbed in v1 — pass a judge model to enable.\n');
  }

  if (flags.updateBaseline) {
    const baseline: BaselineFile = { provider, overall: report.overall, byGroup: report.byGroup };
    writeFileSync(BASELINE_PATH, `${JSON.stringify(baseline, null, 2)}\n`);
    console.log(`  Baseline written to ${BASELINE_PATH}\n`);
  }

  // A live run that misses the targets is a real regression signal; the mock run
  // is a plumbing check and never fails the process.
  if (live && !meetsTargets(report.overall).all) process.exitCode = 1;
}

await main();
