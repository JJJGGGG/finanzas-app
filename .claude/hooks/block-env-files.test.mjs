// Runs the block-env-files hook as Claude Code does (JSON on stdin) and checks the exit
// code: 2 blocks the tool call, 0 lets it through.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const HOOK = join(import.meta.dirname, 'block-env-files.mjs');
const BLOCKED = 2;
const ALLOWED = 0;

function runHook(stdin) {
  return spawnSync(process.execPath, [HOOK], { input: stdin, encoding: 'utf8' }).status;
}

function call(toolName, toolInput) {
  return runHook(JSON.stringify({ tool_name: toolName, tool_input: toolInput }));
}

const cases = [
  ['Read', { file_path: '/repo/.env' }, BLOCKED],
  ['Read', { file_path: '/repo/.env.prod' }, BLOCKED],
  ['Read', { file_path: '/repo/.envrc' }, BLOCKED],
  ['Read', { file_path: '/repo/apps/api/.env.local' }, BLOCKED],
  ['Read', { file_path: '/repo/.environment/x' }, BLOCKED],
  ['Read', { file_path: '/repo/.ENV' }, BLOCKED],
  ['Read', { file_path: '/repo/apps/api/.Env.local' }, BLOCKED],
  ['Read', { file_path: '/repo/.env.example' }, ALLOWED],
  ['Read', { file_path: '/repo/.ENV.EXAMPLE' }, ALLOWED],
  ['Read', { file_path: '/repo/src/environment.ts' }, ALLOWED],
  ['Edit', { file_path: '.env.production' }, BLOCKED],
  ['Write', { file_path: '/repo/.env.backup' }, BLOCKED],
  ['MultiEdit', { file_path: '/repo/.env' }, BLOCKED],
  ['NotebookEdit', { notebook_path: '/repo/.env' }, BLOCKED],
  ['Glob', { pattern: '**/.env*' }, BLOCKED],
  ['Glob', { pattern: '{.env,.env.local}' }, BLOCKED],
  ['Glob', { pattern: '*', path: '/repo/.env.d' }, BLOCKED],
  ['Glob', { pattern: '**/*.ts' }, ALLOWED],
  ['Glob', { pattern: '**/*' }, ALLOWED],
  ['Grep', { pattern: 'FAKE', path: '/repo/.env' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '.env*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', path: '/repo', glob: '.e*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*env*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.local' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '?env*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '.[e]nv*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '[^x]env*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '[!x]env*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.{ts,local}' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.test' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.staging' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.development' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.test.ts' }, ALLOWED],
  ['Grep', { pattern: 'FAKE', glob: '*.ts' }, ALLOWED],
  ['Grep', { pattern: 'FAKE', glob: '**/*.{ts,tsx}' }, ALLOWED],
  ['Grep', { pattern: 'FAKE', glob: 'src/**/*.mjs' }, ALLOWED],
  ['Grep', { pattern: '\\.env', path: '/repo' }, ALLOWED],
  ['Grep', { pattern: 'FAKE' }, ALLOWED],
];

for (const [toolName, toolInput, expected] of cases) {
  const verb = expected === BLOCKED ? 'blocks' : 'allows';
  test(`${verb} ${toolName} ${JSON.stringify(toolInput)}`, () => {
    assert.equal(call(toolName, toolInput), expected);
  });
}

for (const raw of ['not json', 'null', '42']) {
  test(`blocks unreadable input ${raw}`, () => {
    assert.equal(runHook(raw), BLOCKED);
  });
}
