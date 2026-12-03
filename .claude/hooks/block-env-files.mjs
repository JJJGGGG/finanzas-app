// PreToolUse hook: blocks file tools from touching env files. Any path, glob or Glob
// pattern with a segment whose name starts with ".env" (any case) is blocked, except
// ".env.example". A Grep `glob` whose file-name part could match an env file name, such
// as ".e*" or "*.local", is blocked too, because Grep returns file contents.
// It sees only the tool's arguments, not its results, so a search over a whole directory
// still depends on the tool skipping gitignored and hidden files.

const ALLOWED = '.env.example';
// Every name in the settings.json deny list, plus common extras.
const SAMPLE_ENV_NAMES = [
  '.env',
  '.envrc',
  '.env.local',
  '.env.development',
  '.env.development.local',
  '.env.test',
  '.env.staging',
  '.env.prod',
  '.env.production',
];

let input = '';
for await (const chunk of process.stdin) input += chunk;

try {
  const reason = findEnvReference(JSON.parse(input));
  if (reason) block(reason);
} catch {
  block('the hook input could not be read'); // fail closed: this hook guards secrets
}

function findEnvReference(event) {
  if (typeof event !== 'object' || event === null) throw new TypeError('hook input is not an object');
  const toolInput = event.tool_input ?? {};
  // Glob's `pattern` is a path glob; Grep's `pattern` is a content regex and is not checked.
  const paths = [toolInput.file_path, toolInput.notebook_path, toolInput.path, toolInput.glob];
  if (event.tool_name === 'Glob') paths.push(toolInput.pattern);

  const literal = paths.find((value) => typeof value === 'string' && expandBraces(value).some(hasEnvSegment));
  if (literal) return `"${literal}" names an env file`;
  if (event.tool_name === 'Grep' && typeof toolInput.glob === 'string' && globMatchesEnvFile(toolInput.glob)) {
    return `the Grep glob "${toolInput.glob}" can match an env file`;
  }
  return null;
}

// "*.{ts,local}" -> ["*.ts", "*.local"]. Expands the first group, then recurses.
function expandBraces(value) {
  const match = /\{([^{}]*)\}/.exec(value);
  if (!match) return [value];
  const before = value.slice(0, match.index);
  const after = value.slice(match.index + match[0].length);
  return match[1].split(',').flatMap((option) => expandBraces(`${before}${option}${after}`));
}

function hasEnvSegment(path) {
  return path
    .split(/[/\\]/)
    .map((segment) => segment.toLowerCase())
    .some((segment) => segment.startsWith('.env') && segment !== ALLOWED);
}

// Checks the file-name part of each expansion against sample env file names.
// Ripgrep's `*` also matches names that start with a dot.
function globMatchesEnvFile(glob) {
  return expandBraces(glob).some((expansion) => {
    const regex = globSegmentToRegex(expansion.split(/[/\\]/).pop());
    return SAMPLE_ENV_NAMES.some((name) => regex.test(name));
  });
}

function globSegmentToRegex(segment) {
  // Ripgrep negates a class with "[^" or "[!"; normalize to "[!" so "^" is escaped elsewhere.
  const source = segment
    .replace(/\[\^/g, '[!')
    .replace(/[.+^$()|\\]/g, '\\$&')
    .replace(/\*+/g, '.*')
    .replace(/\?/g, '.')
    .replace(/\[!/g, '[^');
  return new RegExp(`^${source}$`, 'i');
}

function block(reason) {
  process.stderr.write(`Blocked: ${reason}. Env files may hold secrets; only .env.example may be read or edited.\n`);
  process.exit(2); // exit code 2 = the tool call is blocked and Claude sees the reason
}
