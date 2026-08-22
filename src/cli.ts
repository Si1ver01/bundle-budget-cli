#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { discoverArtifacts } from './io/discover.js';
import { parseBudgetConfig } from './io/config.js';
import { evaluateBudgets } from './core/evaluate.js';
import { measureArtifacts } from './core/measure.js';
import { renderJsonReport, renderTableReport } from './core/report.js';
import { ExitStatus, type BudgetFormat, type SizeMode } from './core/types.js';

interface Args {
  readonly command: 'check' | 'report';
  readonly config: string;
  readonly format?: BudgetFormat;
  readonly mode?: SizeMode;
  readonly root?: string;
  readonly quiet: boolean;
}

const parseArgs = (argv: readonly string[]): Args => {
  const command = argv[0] === 'report' ? 'report' : argv[0] === 'check' ? 'check' : undefined;
  if (!command) throw new Error('USAGE: expected check or report');
  const get = (name: string): string | undefined => {
    const index = argv.indexOf(name);
    return index >= 0 ? argv[index + 1] : undefined;
  };
  const config = get('--config') ?? 'bundle-budget.config.json';
  const format = get('--format');
  const mode = get('--mode');
  if (format && !['table', 'json'].includes(format))
    throw new Error('USAGE: --format must be table or json');
  if (mode && !['raw', 'gzip', 'brotli'].includes(mode))
    throw new Error('USAGE: --mode must be raw, gzip or brotli');
  const root = get('--root');
  return {
    command,
    config,
    ...(format ? { format: format as BudgetFormat } : {}),
    ...(mode ? { mode: mode as SizeMode } : {}),
    ...(root ? { root } : {}),
    quiet: argv.includes('--quiet'),
  };
};

export const run = async (argv: readonly string[]): Promise<number> => {
  try {
    const args = parseArgs(argv);
    const raw = JSON.parse(await readFile(resolve(args.config), 'utf8')) as unknown;
    const parsed = parseBudgetConfig(raw);
    const config = {
      ...parsed,
      ...(args.root ? { root: args.root } : {}),
      ...(args.mode ? { mode: args.mode } : {}),
      ...(args.format ? { format: args.format } : {}),
    };
    const artifacts = await discoverArtifacts(config.root, config.include, config.exclude);
    const measurements = await measureArtifacts(artifacts, config.mode);
    const result = evaluateBudgets(measurements, config);
    if (!args.quiet)
      process.stdout.write(
        (config.format === 'json' ? renderJsonReport(result) : renderTableReport(result)) + '\n',
      );
    return result.ok ? ExitStatus.pass : ExitStatus.violation;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'CLI_ERROR';
    process.stderr.write(
      `${JSON.stringify({ level: 'ERROR', code: message.split(':')[0] ?? 'CLI_ERROR' })}\n`,
    );
    return message.startsWith('USAGE:') || message.startsWith('INVALID_CONFIG:')
      ? ExitStatus.usage
      : ExitStatus.error;
  }
};

if (import.meta.url === `file://${process.argv[1]}`) {
  void run(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
