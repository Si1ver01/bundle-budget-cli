import type { ArtifactMeasurement, BudgetConfig, BudgetViolation, CheckResult } from './types.js';

const matches = (path: string, patterns: readonly string[]): boolean =>
  patterns.some((pattern) => {
    const escaped = pattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\?/g, '.')
      .replace(/\*\*\//g, '__GLOBSTAR_SLASH__')
      .replace(/\*\*/g, '__GLOBSTAR__')
      .replace(/\*/g, '[^/]*')
      .replace(/__GLOBSTAR_SLASH__/g, '(?:.*/)?')
      .replace(/__GLOBSTAR__/g, '.*');
    return new RegExp(`^${escaped}$`).test(path);
  });

export const evaluateBudgets = (
  measurements: readonly ArtifactMeasurement[],
  config: BudgetConfig,
): CheckResult => {
  const violations: BudgetViolation[] = [];
  for (const rule of config.budgets) {
    const selected = measurements.filter(
      (item) =>
        (rule.kind === 'any' || item.kind === rule.kind) &&
        item.mode === rule.mode &&
        matches(item.path, rule.include),
    );
    if (selected.length === 0) {
      violations.push({
        code: 'MISSING_ARTIFACT',
        rule: rule.name,
        actual: 0,
        max: rule.maxBytes,
        mode: rule.mode,
      });
      continue;
    }
    const actual = selected.reduce((sum, item) => sum + item.size, 0);
    if (actual > rule.maxBytes)
      violations.push({
        code: 'BUDGET_EXCEEDED',
        rule: rule.name,
        actual,
        max: rule.maxBytes,
        mode: rule.mode,
      });
  }
  for (const [path, max] of Object.entries(config.perFile ?? {}).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const item = measurements.find((entry) => entry.path === path && entry.mode === config.mode);
    if (item && item.size > max)
      violations.push({
        code: 'FILE_BUDGET_EXCEEDED',
        rule: `file:${path}`,
        path,
        actual: item.size,
        max,
        mode: item.mode,
      });
  }
  const totals = measurements.reduce<Record<string, number>>((result, item) => {
    const key = `${item.kind}:${item.mode}`;
    result[key] = (result[key] ?? 0) + item.size;
    return result;
  }, {});
  return { ok: violations.length === 0, measurements, violations, errors: [], totals };
};
