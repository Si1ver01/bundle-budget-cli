import { describe, expect, it } from 'vitest';
import { evaluateBudgets } from '../../src/core/evaluate.js';
import { measureArtifacts } from '../../src/core/measure.js';
import { parseBudgetConfig } from '../../src/io/config.js';

describe('budget engine', () => {
  it('validates config and evaluates deterministic limits', async () => {
    const config = parseBudgetConfig({
      root: 'dist',
      include: ['**/*.js'],
      budgets: [{ name: 'js', kind: 'js', maxBytes: 3, mode: 'raw', include: ['**/*.js'] }],
    });
    const measurements = await measureArtifacts(
      [
        {
          path: 'app.js',
          absolutePath: '/tmp/app.js',
          kind: 'js',
          bytes: new Uint8Array([1, 2, 3, 4]),
        },
      ],
      'raw',
    );
    const result = evaluateBudgets(measurements, config);
    expect(result.ok).toBe(false);
    expect(result.violations[0]).toMatchObject({ code: 'BUDGET_EXCEEDED', actual: 4, max: 3 });
  });

  it('rejects unknown keys and invalid limits', () => {
    expect(() => parseBudgetConfig({ budgets: [], extra: true })).toThrow('INVALID_CONFIG');
    expect(() => parseBudgetConfig({ budgets: [{ name: 'x', maxBytes: -1 }] })).toThrow(
      'INVALID_CONFIG',
    );
  });
});
