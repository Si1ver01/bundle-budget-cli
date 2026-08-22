import { spawnSync } from 'node:child_process';

const levels = { DEBUG: 10, INFO: 20, WARN: 30, ERROR: 40 };
const configured = String(
  process.env.LOG_LEVEL ?? (process.env.DEBUG ? 'DEBUG' : 'INFO'),
).toUpperCase();
const threshold = levels[configured] ?? levels.INFO;
if (!(configured in levels) && configured !== '')
  console.warn(JSON.stringify({ level: 'WARN', code: 'UNSUPPORTED_LOG_LEVEL' }));
const log = (level, message, fields = {}) => {
  if (levels[level] >= threshold) console.error(JSON.stringify({ level, message, ...fields }));
};
const [, , stage = 'command', ...raw] = process.argv;
const groups = [[]];
for (const token of raw) {
  if (token === ':::') groups.push([]);
  else groups.at(-1)?.push(token);
}
log('INFO', 'stage-start', { stage, node: process.version, commandCount: groups.length });
for (const command of groups) {
  const [executable, ...args] = command;
  const started = Date.now();
  log('DEBUG', 'command-start', {
    stage,
    executable,
    args: args.map((arg) => (/token|secret|password|cookie/i.test(arg) ? '[redacted]' : arg)),
  });
  const result = spawnSync(executable, args, { shell: false, stdio: 'inherit', env: process.env });
  const durationMs = Date.now() - started;
  if (result.status !== 0) {
    log('ERROR', 'command-failed', { stage, executable, exitCode: result.status ?? 1, durationMs });
    process.exit(result.status ?? 1);
  }
  log('DEBUG', 'command-complete', { stage, executable, durationMs });
}
log('INFO', 'stage-complete', { stage, commandCount: groups.length });
