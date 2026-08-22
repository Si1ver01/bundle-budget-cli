import { describe, expect, it } from 'vitest';
import { run } from '../../src/cli.js';

describe('CLI exit contract', () => {
  it('returns usage status for an unknown command', async () => {
    await expect(run(['unknown'])).resolves.toBe(2);
  });
});
