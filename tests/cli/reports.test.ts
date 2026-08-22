import { describe, expect, it } from 'vitest';
import { renderJsonReport, renderTableReport } from '../../src/core/report.js';

const result = {
  ok: false,
  measurements: [
    { path: 'app.js', kind: 'js' as const, bytes: 12, mode: 'raw' as const, size: 12 },
  ],
  violations: [
    { code: 'BUDGET_EXCEEDED' as const, rule: 'js', actual: 12, max: 10, mode: 'raw' as const },
  ],
  errors: [],
  totals: { 'js:raw': 12 },
};

describe('reports', () => {
  it('renders stable table and versioned JSON', () => {
    expect(renderTableReport(result)).toContain('FAIL: 1 violation(s)');
    expect(JSON.parse(renderJsonReport(result))).toMatchObject({ version: 1, ok: false });
  });
});
