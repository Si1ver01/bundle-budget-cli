import type { CheckResult } from './types.js';

export const renderJsonReport = (result: CheckResult): string =>
  JSON.stringify(
    {
      version: 1,
      ok: result.ok,
      measurements: result.measurements,
      violations: result.violations,
      errors: result.errors,
      totals: result.totals,
    },
    null,
    2,
  );

export const renderTableReport = (result: CheckResult): string => {
  const lines = ['Bundle budget report', '====================', ''];
  for (const item of result.measurements)
    lines.push(`${item.path}  ${item.size} bytes (${item.mode})`);
  if (result.measurements.length === 0) lines.push('No matching artifacts.');
  lines.push('', result.ok ? 'PASS' : `FAIL: ${result.violations.length} violation(s)`);
  for (const violation of result.violations)
    lines.push(
      `- ${violation.rule}: ${violation.actual} > ${violation.max} bytes (${violation.mode})`,
    );
  return lines.join('\n');
};
