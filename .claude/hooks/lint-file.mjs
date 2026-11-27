import { execFileSync } from 'node:child_process';

let input = '';
for await (const chunk of process.stdin) input += chunk;
const file = JSON.parse(input).tool_input?.file_path ?? '';

if (!/\.(ts|tsx|js|jsx)$/.test(file)) process.exit(0);

try {
  execFileSync('npx', ['eslint', '--max-warnings', '0', '--no-warn-ignored', file], { stdio: 'pipe' });
} catch (error) {
  process.stderr.write(`${error.stdout ?? ''}${error.stderr ?? ''}`);
  process.exit(2); // exit code 2 = Claude sees the output and must fix it
}