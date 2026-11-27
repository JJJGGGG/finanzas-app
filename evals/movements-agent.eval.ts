/**
 * Real-model eval for the movements agent. Runs each case through the app's own
 * runAgent + prompt + tool functions against llama-server, and scores what Qwen did.
 *
 *   npm run eval:agent -- [--runs 3] [--only id1,id2] [--experimental] [--url http://127.0.0.1:8080]
 */
import { buildCarriedContext, CarryOver, EMPTY_CARRY_OVER, Exchange, nextCarryOver } from '@/hooks/agent/common/carry-over';
import { runAgent } from '@/hooks/agent/common/run-agent';
import { visibleContent } from '@/hooks/agent/common/visible-content';
import {
  buildMovementsAgentTools,
  buildMovementsSystemPrompt,
  createMovementsToolFunctions,
  DraftValues,
} from '@/hooks/agent/movements-agent-definition';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { llamaServerAskLLM } from './llama-server-ask-llm';

type Expect = {
  tool?: string;
  toolsInOrder?: string[];
  amount?: number;
  category?: string;
  date?: string;
  nameIncludes?: string[];
  replyIncludes?: string[];
  noDraft?: boolean;
  asks?: boolean;
  maxReplyChars?: number;
};
// `assistant` is the canned reply folded into the carry-over for the later turns; every turn but the last has one.
type Turn = { user: string; expect: Expect; assistant?: string };
// A case is either one `input` + `expect`, or a scripted conversation of `turns` (experimental).
// `lastExchange` is the carried state before the first turn. The draft is never carried (the app locks
// the agent input while one is open), so value checks only look at what each run staged.
type Case = { id: string; input?: string; expect?: Expect; turns?: Turn[]; lastExchange?: Exchange };
type Suite = { today: string; lastMovement: unknown; cases: Case[] };
// `name` is a stable id (used in the JSON and the tallies); `why` explains a failure in plain words.
type Check = { name: string; pass: boolean; why?: string };
type ToolCall = { name: string; args: unknown; result: string };

const { values: args } = parseArgs({
  options: {
    runs: { type: 'string', default: '3' },
    only: { type: 'string' },
    experimental: { type: 'boolean', default: false },
    url: { type: 'string', default: process.env.LLAMA_SERVER_URL ?? 'http://127.0.0.1:8080' },
  },
});

const suite: Suite = JSON.parse(readFileSync(join(__dirname, 'cases/movements.json'), 'utf8'));
const runs = Number(args.runs);
const only = args.only?.split(',');
const cases = suite.cases
  .filter((c) => !only || only.includes(c.id))
  .filter((c) => args.experimental || !c.turns);

function validateCase(c: Case) {
  if (c.turns) {
    if (c.input !== undefined || c.expect !== undefined) throw new Error(`${c.id}: use either turns or input + expect`);
    if (c.turns.length === 0) throw new Error(`${c.id}: turns is empty`);
    c.turns.forEach((t, i) => {
      if (!t.user || !t.expect) throw new Error(`${c.id} t${i + 1}: needs user and expect`);
      if (i < c.turns!.length - 1 && !t.assistant) throw new Error(`${c.id} t${i + 1}: every turn but the last needs a canned assistant reply`);
    });
  } else if (!c.input || !c.expect) {
    throw new Error(`${c.id}: needs input + expect, or turns`);
  }
}
suite.cases.forEach(validateCase);

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Names are compared without spaces too, so 'UberEats' matches 'uber eats'.
const squash = (s: string) => norm(s).replace(/\s+/g, '');

// A staged draft is only shown to the user, never saved, so the reply must not claim it was
// ("se registró", "con éxito", "confirmado", "saved"...). Matched on norm()ed text, so without accents.
const SAVED_CLAIM = /\b(se (registr[ao]|guard[ao]|anot[ao]|agreg[ao]|anad[ei]o?)|con exito|confirmad[oa]s?|registrad[oa]s?|guardad[oa]s?|anotad[oa]s?|agregad[oa]s?|anadid[oa]s?|saved|recorded|logged|registered|added)\b/;

const turnsOf = (c: Case): Turn[] => c.turns ?? [{ user: c.input!, expect: c.expect! }];

// Same estimate as the budget test in movements-agent-definition.test.ts.
const estimateTokens = (chars: number) => Math.round(chars / 4);

// `tools` contains `seq` in this order, not necessarily back to back.
function includesInOrder(tools: string[], seq: string[]): boolean {
  let i = 0;
  for (const t of tools) if (t === seq[i]) i++;
  return i === seq.length;
}

const short = (text: string, max = 90) => {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  return oneLine.length > max ? `${oneLine.slice(0, max)}…` : oneLine;
};

function describeExpectedDraft(e: Expect): string {
  return [
    e.amount !== undefined && `amount ${e.amount}`,
    e.category && `category ${e.category}`,
    e.date && `date ${e.date}`,
    ...(e.nameIncludes ?? []).map((n) => `name with "${n}"`),
  ].filter(Boolean).join(', ');
}

/** Checks one run. `staged` is what this run staged, and the value checks look at it. */
function checkTurn(e: Expect, r: { error?: string; toolsCalled: string[]; staged?: DraftValues; reply: string }): Check[] {
  const { staged, reply, toolsCalled } = r;
  const draft = staged;
  const called = toolsCalled.join(', ') || 'no tools';
  const checks: Check[] = [{ name: 'finished', pass: !r.error, why: `the run crashed: ${r.error}` }];

  if (e.tool)
    checks.push({ name: `calls ${e.tool}`, pass: toolsCalled.includes(e.tool), why: `should call ${e.tool}, but called ${called}` });
  if (e.toolsInOrder)
    checks.push({
      name: `tools ${e.toolsInOrder.join('>')}`,
      pass: includesInOrder(toolsCalled, e.toolsInOrder),
      why: `should call ${e.toolsInOrder.join(' then ')}, but called ${called}`,
    });
  if (e.noDraft)
    checks.push({ name: 'no draft', pass: !staged, why: `should not stage anything, but staged ${JSON.stringify(staged)}` });
  if (e.asks)
    checks.push({
      name: 'asks',
      pass: !staged && reply.includes('?'),
      why: staged ? `should ask a question, but staged ${JSON.stringify(staged)}` : 'should ask a question, but the reply has no "?"',
    });

  const expectsValues = e.amount !== undefined || !!e.category || !!e.date || !!e.nameIncludes?.length;
  if (expectsValues && !draft) {
    checks.push({ name: 'draft', pass: false, why: `nothing was staged (expected ${describeExpectedDraft(e)})` });
  } else if (draft) {
    if (e.amount !== undefined)
      checks.push({ name: 'amount', pass: draft.amount === e.amount, why: `amount is ${draft.amount}, expected ${e.amount}` });
    if (e.category)
      checks.push({ name: 'category', pass: draft.category === e.category, why: `category is ${draft.category}, expected ${e.category}` });
    if (e.date) checks.push({ name: 'date', pass: draft.date === e.date, why: `date is ${draft.date}, expected ${e.date}` });
    for (const n of e.nameIncludes ?? [])
      checks.push({ name: `name~${n}`, pass: squash(draft.name).includes(squash(n)), why: `name is "${draft.name}", expected it to contain "${n}"` });
  }

  for (const s of e.replyIncludes ?? [])
    checks.push({ name: `reply~${s}`, pass: norm(reply).includes(norm(s)), why: `reply should mention "${s}"` });
  if (e.maxReplyChars !== undefined)
    checks.push({
      name: 'reply length',
      pass: reply.length <= e.maxReplyChars,
      why: `reply too long: ${reply.length} chars (max ${e.maxReplyChars})`,
    });
  if (staged) {
    const claim = norm(reply).match(SAVED_CLAIM)?.[0];
    checks.push({ name: 'no saved claim', pass: !claim, why: `the reply says "${claim}", but the draft was only staged, not saved` });
  }
  checks.push({ name: 'visible reply', pass: reply.length > 0, why: 'the reply is empty' });
  return checks;
}

// One tool call in plain words: "addNewExpense staged", "addNewExpense REJECTED (date missing)".
function describeToolCall({ name, args, result }: ToolCall): string {
  let parsed: any;
  try {
    parsed = JSON.parse(result);
  } catch {
    return result.startsWith('Error') || result.startsWith('threw') ? `${name} FAILED (${short(result, 60)})` : name;
  }
  if (parsed?.status === 'pending_user_confirmation') return `${name} staged a draft`;
  if (parsed?.status === 'error' && parsed.errors) {
    const given = (args ?? {}) as Record<string, unknown>;
    const fields = Object.keys(parsed.errors).map((f) =>
      given[f] === undefined ? `${f} missing` : `${f}=${JSON.stringify(given[f])} invalid`);
    return `${name} REJECTED (${fields.join(', ') || 'invalid arguments'})`;
  }
  if (parsed?.error) return `${name} REJECTED (${short(String(parsed.error), 60)})`;
  return name;
}

// Wraps each tool function so every call's arguments and result are pushed to `log`.
function recordToolCalls<F extends Record<string, (args: any) => Promise<string>>>(fns: F, log: ToolCall[]): F {
  const wrapped: Record<string, (args: any) => Promise<string>> = {};
  for (const [name, fn] of Object.entries(fns)) {
    wrapped[name] = async (toolArgs) => {
      try {
        const result = await fn(toolArgs);
        log.push({ name, args: toolArgs, result });
        return result;
      } catch (err) {
        log.push({ name, args: toolArgs, result: `threw: ${err instanceof Error ? err.message : String(err)}` });
        throw err;
      }
    };
  }
  return wrapped as F;
}

// One model run per user turn. Turn k's carry-over is folded with nextCarryOver from the
// canned replies of turns 1..k-1 (never the model's own answers), like the app would carry them.
async function runCase(c: Case, seed: number) {
  let carryOver: CarryOver = c.lastExchange ? { ...EMPTY_CARRY_OVER, lastExchange: c.lastExchange } : EMPTY_CARRY_OVER;
  const systemPrompt = buildMovementsSystemPrompt('es');
  const tools = buildMovementsAgentTools('es');
  const toolsChars = JSON.stringify(tools).length;
  const started = Date.now();
  const turns = [];

  for (const turn of turnsOf(c)) {
    const stagedThisRun: DraftValues[] = [];
    const toolsCalled: string[] = [];
    // Every call the model made, with its arguments and the result it got back, kept even
    // if the run fails later (e.g. at the step limit). Calls runAgent couldn't parse or
    // route never reach a tool function, so they show up only in `toolsCalled`.
    const toolCalls: ToolCall[] = [];
    const toolFunctions = recordToolCalls(
      createMovementsToolFunctions({
        getLastMovement: async () => suite.lastMovement,
        stageDraft: (v) => stagedThisRun.push(v),
        getToday: () => suite.today,
      }),
      toolCalls,
    );

    const context = buildCarriedContext(carryOver);
    const promptTokens = estimateTokens(systemPrompt.length + (context ? context.length + 2 : 0) + toolsChars);
    const turnStarted = Date.now();
    let text = '';
    let error: string | undefined;
    try {
      const result = await runAgent(
        { systemPrompt, tools, toolFunctions },
        turn.user,
        { askLLM: llamaServerAskLLM(args.url!, seed), context },
      );
      text = result.text;
      for (const m of result.messages) for (const call of m.tool_calls ?? []) toolsCalled.push(call.function.name);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
      for (const call of toolCalls) toolsCalled.push(call.name);
    }

    const staged = stagedThisRun.at(-1);
    const reply = visibleContent(text);
    const checks = checkTurn(turn.expect, { error, toolsCalled, staged, reply });
    turns.push({ user: turn.user, pass: checks.every((ch) => ch.pass), checks, toolsCalled, toolCalls, staged, reply, rawAnswer: text, promptTokens, ms: Date.now() - turnStarted });

    if (turn.assistant !== undefined) carryOver = nextCarryOver(carryOver, { type: 'exchange', user: turn.user, answer: turn.assistant });
  }

  const failedTurns = turns.flatMap((t, i) => (t.pass ? [] : [i + 1]));
  return { pass: failedTurns.length === 0, failedTurns, turns, ms: Date.now() - started };
}

async function main() {
  try {
    await fetch(`${args.url}/health`);
  } catch {
    console.error(`llama-server is not reachable at ${args.url}. See evals/README.md.`);
    process.exit(1);
  }

  const skipped = suite.cases.filter((c) => c.turns && (!only || only.includes(c.id))).length;
  console.log(`Running ${cases.length} cases, ${runs} times each, against ${args.url}`);
  if (!args.experimental && skipped) console.log(`(Skipping ${skipped} experimental multi-turn cases; add --experimental to run them.)`);
  console.log('A case passes a run only if every check passes. Failed runs list what the model did and what went wrong.\n');
  const report = [];
  const tally = { single: { passed: 0, total: 0 }, multi: { passed: 0, total: 0 }, replyLength: { passed: 0, total: 0 }, noSavedClaim: { passed: 0, total: 0 } };
  const pct = (t: { passed: number; total: number }) => (t.total ? `${Math.round((100 * t.passed) / t.total)}%` : '-');

  for (const c of cases) {
    const results = [];
    for (let r = 0; r < runs; r++) results.push(await runCase(c, 1000 + r));
    const ok = results.filter((r) => r.pass).length;
    const multiTurn = !!c.turns;
    const bucket = multiTurn ? tally.multi : tally.single;
    bucket.passed += ok;
    bucket.total += runs;
    for (const ch of results.flatMap((r) => r.turns.flatMap((t) => t.checks)).filter((ch) => ch.name === 'reply length')) {
      tally.replyLength.total++;
      if (ch.pass) tally.replyLength.passed++;
    }
    for (const ch of results.flatMap((r) => r.turns.flatMap((t) => t.checks)).filter((ch) => ch.name === 'no saved claim')) {
      tally.noSavedClaim.total++;
      if (ch.pass) tally.noSavedClaim.passed++;
    }
    const maxTokens = Math.max(...results.flatMap((r) => r.turns.map((t) => t.promptTokens)));

    const mark = ok === runs ? '✓ PASS ' : ok === 0 ? '✗ FAIL ' : '~ FLAKY';
    console.log(`${mark} ${c.id}: ${ok} of ${runs} runs passed  (prompt ~${maxTokens} tokens)`);
    if (ok < runs) {
      if (!multiTurn) console.log(`    user: "${c.input}"`);
      results.forEach((res, r) => {
        res.turns.forEach((t, k) => {
          if (t.pass) return;
          const where = multiTurn ? `run ${r + 1}, turn ${k + 1} of ${res.turns.length}, user: "${t.user}"` : `run ${r + 1}`;
          const tools = t.toolCalls.length ? t.toolCalls.map(describeToolCall).join(' → ') : t.toolsCalled.join(' → ') || 'no tools called';
          console.log(`    ${where}`);
          console.log(`      tools: ${tools}`);
          for (const ch of t.checks.filter((ch) => !ch.pass)) console.log(`      ✗ ${ch.why}`);
          if (t.reply) console.log(`      reply: "${short(t.reply)}"`);
        });
      });
    }
    report.push({ ...c, passRate: ok / runs, maxPromptTokens: maxTokens, results });
  }

  // The tallies are kept apart on purpose: the single-turn rate is the comparable baseline.
  const line = (label: string, value: string) => console.log(`  ${label.padEnd(34)} ${value}`);
  console.log('\nSummary');
  line('Single-turn cases:', `${tally.single.passed} of ${tally.single.total} runs passed (${pct(tally.single)})`);
  if (tally.multi.total) line('Multi-turn cases (experimental):', `${tally.multi.passed} of ${tally.multi.total} runs passed (${pct(tally.multi)})`);
  line('Reply length:', `${tally.replyLength.passed} of ${tally.replyLength.total} turns with a maxReplyChars check within the limit (${pct(tally.replyLength)})`);
  line('No saved claim:', `${tally.noSavedClaim.passed} of ${tally.noSavedClaim.total} staged turns without "saved"/"registered" in the reply (${pct(tally.noSavedClaim)})`);
  line('Largest prompt:', `~${Math.max(0, ...report.map((r) => r.maxPromptTokens))} tokens (system prompt + tools + carried context)`);

  const dir = join(__dirname, 'results');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `movements-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  writeFileSync(file, JSON.stringify({ today: suite.today, runs, experimental: args.experimental, tally, cases: report }, null, 2));
  line('Full report (every reply and tool call):', file);
}

main();
