/**
 * Real-model eval for the movements agent. Runs each case through the app's own
 * runAgent + prompt + tool functions against llama-server, and scores what Qwen did.
 *
 *   npm run eval:agent -- [--runs 3] [--only id1,id2] [--url http://127.0.0.1:8080]
 */
import { describeExchange, Exchange, joinContextBlocks } from '@/hooks/agent/common/carry-over';
import { runAgent } from '@/hooks/agent/common/run-agent';
import {
  buildMovementsSystemPrompt,
  createMovementsToolFunctions,
  describeDraft,
  DraftValues,
  MOVEMENTS_AGENT_TOOLS,
} from '@/hooks/agent/movements-agent-definition';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { llamaServerAskLLM } from './llama-server-ask-llm';

type Expect = {
  tool?: string;
  amount?: number;
  category?: string;
  date?: string;
  nameIncludes?: string[];
  replyIncludes?: string[];
  noDraft?: boolean;
};
type Case = { id: string; input: string; draft?: DraftValues; lastExchange?: Exchange; expect: Expect };
type Suite = { today: string; lastMovement: unknown; cases: Case[] };
type Check = { name: string; pass: boolean; detail?: string };

const { values: args } = parseArgs({
  options: {
    runs: { type: 'string', default: '3' },
    only: { type: 'string' },
    url: { type: 'string', default: process.env.LLAMA_SERVER_URL ?? 'http://127.0.0.1:8080' },
  },
});

const suite: Suite = JSON.parse(readFileSync(join(__dirname, 'cases/movements.json'), 'utf8'));
const runs = Number(args.runs);
const only = args.only?.split(',');
const cases = only ? suite.cases.filter((c) => only.includes(c.id)) : suite.cases;

const visible = (s: string) => s.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').replace(/<tool_call>[\s\S]*?(<\/tool_call>|$)/g, '').trim();
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

async function runCase(c: Case, seed: number) {
  const staged: DraftValues[] = [];
  const toolsCalled: string[] = [];
  const toolFunctions = createMovementsToolFunctions({
    getLastMovement: async () => suite.lastMovement,
    stageDraft: (v) => staged.push(v),
    getToday: () => suite.today,
  });

  const started = Date.now();
  let text = '';
  let error: string | undefined;
  try {
    const result = await runAgent(
      { systemPrompt: buildMovementsSystemPrompt(suite.today, 'es'), tools: MOVEMENTS_AGENT_TOOLS, toolFunctions },
      c.input,
      {
        askLLM: llamaServerAskLLM(args.url!, seed),
        context: joinContextBlocks([c.lastExchange && describeExchange(c.lastExchange), describeDraft(c.draft)]),
      },
    );
    text = result.text;
    for (const m of result.messages) for (const call of m.tool_calls ?? []) toolsCalled.push(call.function.name);
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }

  const draft = staged.at(-1);
  const reply = visible(text);
  const e = c.expect;
  const checks: Check[] = [{ name: 'finished', pass: !error, detail: error }];

  if (e.tool) checks.push({ name: `calls ${e.tool}`, pass: toolsCalled.includes(e.tool), detail: toolsCalled.join(',') || 'none' });
  if (e.noDraft) checks.push({ name: 'no draft', pass: !draft, detail: draft && JSON.stringify(draft) });
  if (e.amount !== undefined) checks.push({ name: 'amount', pass: draft?.amount === e.amount, detail: String(draft?.amount) });
  if (e.category) checks.push({ name: 'category', pass: draft?.category === e.category, detail: draft?.category });
  if (e.date) checks.push({ name: 'date', pass: draft?.date === e.date, detail: draft?.date });
  for (const s of e.nameIncludes ?? [])
    checks.push({ name: `name~${s}`, pass: !!draft && norm(draft.name).includes(norm(s)), detail: draft?.name });
  for (const s of e.replyIncludes ?? [])
    checks.push({ name: `reply~${s}`, pass: norm(reply).includes(norm(s)), detail: reply.slice(0, 80) });
  checks.push({ name: 'visible reply', pass: reply.length > 0 });

  return { pass: checks.every((ch) => ch.pass), checks, toolsCalled, draft, reply, ms: Date.now() - started };
}

async function main() {
  try {
    await fetch(`${args.url}/health`);
  } catch {
    console.error(`llama-server is not reachable at ${args.url}. See evals/README.md.`);
    process.exit(1);
  }

  console.log(`Running ${cases.length} cases x ${runs} runs against ${args.url}\n`);
  const report = [];
  let passed = 0;
  let total = 0;

  for (const c of cases) {
    const results = [];
    for (let r = 0; r < runs; r++) results.push(await runCase(c, 1000 + r));
    const ok = results.filter((r) => r.pass).length;
    passed += ok;
    total += runs;

    const failedChecks = [...new Set(results.flatMap((r) => r.checks.filter((ch) => !ch.pass).map((ch) => `${ch.name}(${ch.detail ?? ''})`)))];
    const mark = ok === runs ? 'PASS' : ok === 0 ? 'FAIL' : 'FLAKY';
    console.log(`${mark.padEnd(5)} ${String(ok).padStart(2)}/${runs}  ${c.id.padEnd(22)} ${failedChecks.join('  ').slice(0, 140)}`);
    report.push({ ...c, passRate: ok / runs, results });
  }

  console.log(`\nOverall: ${passed}/${total} runs passed (${((100 * passed) / total).toFixed(1)}%)`);

  const dir = join(__dirname, 'results');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `movements-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  writeFileSync(file, JSON.stringify({ today: suite.today, runs, passed, total, cases: report }, null, 2));
  console.log(`Report: ${file}`);
}

main();
