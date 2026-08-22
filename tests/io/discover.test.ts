import { describe, expect, it } from 'vitest';
import { discoverArtifacts, type DiscoveryIO } from '../../src/io/discover.js';

describe('artifact discovery', () => {
  it('normalizes paths and classifies artifacts', async () => {
    const io: DiscoveryIO = {
      glob: () => Promise.resolve(['main.css', 'app.js']),
      readFile: (path) => Promise.resolve(new TextEncoder().encode(path)),
      stat: () => Promise.resolve({ isFile: () => true }),
      realpath: (path) => Promise.resolve(path),
    };
    const result = await discoverArtifacts('/tmp/project', ['**/*'], [], io);
    expect(result.map((item) => [item.path, item.kind])).toEqual([
      ['app.js', 'js'],
      ['main.css', 'css'],
    ]);
  });

  it('rejects traversal patterns', async () => {
    const io = {
      glob: () => Promise.resolve(['../secret.js']),
      readFile: () => Promise.resolve(new Uint8Array()),
      stat: () => Promise.resolve({ isFile: () => true }),
      realpath: (path: string) => Promise.resolve(path),
    } satisfies DiscoveryIO;
    await expect(discoverArtifacts('/tmp/project', ['**/*'], [], io)).rejects.toThrow(
      'PATH_TRAVERSAL',
    );
  });
});
