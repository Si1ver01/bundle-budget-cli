import type { BudgetConfig, BudgetFormat, BudgetRule, SizeMode } from '../core/types.js';

const modes = new Set<SizeMode>(['raw', 'gzip', 'brotli']);
const formats = new Set<BudgetFormat>(['table', 'json']);
const keys = new Set(['root', 'include', 'exclude', 'budgets', 'perFile', 'mode', 'format']);

const fail = (message: string): never => {
  throw new Error(`INVALID_CONFIG: ${message}`);
};
const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;
const stringArray = (value: unknown, field: string): string[] => {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.some((item) => typeof item !== 'string' || item.length === 0)
  )
    fail(`${field} must contain patterns`);
  return value as string[];
};

export const parseBudgetConfig = (input: unknown): BudgetConfig => {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('config must be an object');
  const value = input as Record<string, unknown>;
  for (const key of Object.keys(value)) if (!keys.has(key)) fail(`unknown key ${key}`);
  const rootValue = value.root;
  const root =
    rootValue === undefined
      ? '.'
      : typeof rootValue === 'string' && rootValue.trim() !== ''
        ? rootValue
        : fail('root must be a non-empty string');
  const include: unknown = value.include ?? ['dist/**/*.{js,css}'];
  const exclude: unknown = value.exclude ?? [];
  const includePatterns = stringArray(include, 'include');
  const excludePatterns =
    Array.isArray(exclude) && exclude.every((item) => typeof item === 'string' && item.length > 0)
      ? (exclude as string[])
      : fail('exclude must contain patterns');
  const mode = value.mode ?? 'raw';
  const format = value.format ?? 'table';
  if (!modes.has(mode as SizeMode)) fail(`unsupported mode ${String(mode)}`);
  if (!formats.has(format as BudgetFormat)) fail(`unsupported format ${String(format)}`);
  if (!Array.isArray(value.budgets) || value.budgets.length === 0)
    fail('budgets must be non-empty');
  const names = new Set<string>();
  const budgets: BudgetRule[] = (value.budgets as unknown[]).map((raw: unknown, index: number) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
      fail(`budgets[${index}] must be an object`);
    const item = raw as Record<string, unknown>;
    const nameValue: unknown = item.name ?? `budget-${index + 1}`;
    const kind = item.kind ?? 'any';
    const maxBytes = finite(item.maxBytes)
      ? item.maxBytes
      : fail(`budgets[${index}].maxBytes must be non-negative and finite`);
    const ruleMode = item.mode ?? mode;
    const name =
      typeof nameValue === 'string' && nameValue.trim() !== ''
        ? nameValue
        : fail(`budgets[${index}].name must be unique`);
    const patterns: unknown = item.include ?? includePatterns;
    if (names.has(name)) fail(`budgets[${index}].name must be unique`);
    if (!['js', 'css', 'other', 'any'].includes(String(kind)))
      fail(`budgets[${index}].kind is invalid`);
    if (!modes.has(ruleMode as SizeMode)) fail(`budgets[${index}].mode is invalid`);
    const patternValues = stringArray(patterns, `budgets[${index}].include`);
    names.add(name);
    return {
      name,
      kind: kind as BudgetRule['kind'],
      maxBytes,
      mode: ruleMode as SizeMode,
      include: patternValues,
    };
  });
  let perFile: Readonly<Record<string, number>> | undefined;
  if (value.perFile !== undefined) {
    if (!value.perFile || typeof value.perFile !== 'object' || Array.isArray(value.perFile))
      fail('perFile must be an object');
    const entries = Object.entries(value.perFile as Record<string, unknown>);
    if (entries.some(([key, limit]) => key.includes('..') || !finite(limit)))
      fail('perFile contains invalid path or limit');
    perFile = Object.fromEntries(entries) as Record<string, number>;
  }
  return {
    root,
    include: includePatterns,
    exclude: excludePatterns,
    budgets,
    ...(perFile ? { perFile } : {}),
    mode: mode as SizeMode,
    format: format as BudgetFormat,
  };
};
