import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const exec = promisify(execFile);
const temp = await mkdtemp(join(tmpdir(), 'bundle-budget-pack-'));
try {
  const { stdout } = await exec('npm', ['pack', '--dry-run', '--json'], {
    env: { ...process.env, npm_config_cache: join(temp, 'npm-cache') },
  });
  const files = JSON.parse(stdout)[0]?.files?.map(({ path }) => path) ?? [];
  const forbidden = files.filter((file) =>
    /(^|\/)(tests?|\.env|node_modules)(\/|$)|\.map$/.test(file),
  );
  if (forbidden.length || !files.includes('dist/index.js') || !files.includes('dist/cli.js'))
    throw new Error('PACKAGE_ALLOWLIST_FAILED');
  const pkg = JSON.parse(await readFile('package.json', 'utf8'));
  console.log(
    JSON.stringify({
      level: 'INFO',
      message: 'package check passed',
      name: pkg.name,
      version: pkg.version,
      files: files.length,
    }),
  );
} catch (error) {
  console.error(
    JSON.stringify({
      level: 'ERROR',
      code: error instanceof Error ? error.message : 'PACKAGE_CHECK_FAILED',
    }),
  );
  process.exitCode = 1;
} finally {
  await rm(temp, { recursive: true, force: true });
}
