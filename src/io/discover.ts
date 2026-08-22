import { readFile, realpath, stat } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import fg from 'fast-glob';
import type { ArtifactInput, ArtifactKind } from '../core/types.js';

export interface DiscoveryIO {
  readonly glob: (
    patterns: readonly string[],
    options: { readonly cwd: string; readonly ignore: readonly string[] },
  ) => Promise<string[]>;
  readonly readFile: (path: string) => Promise<Uint8Array>;
  readonly stat: (path: string) => Promise<{ readonly isFile: () => boolean }>;
  readonly realpath: (path: string) => Promise<string>;
}

export const systemDiscoveryIO: DiscoveryIO = {
  glob: (patterns, options) =>
    fg([...patterns], {
      cwd: options.cwd,
      ignore: [...options.ignore],
      onlyFiles: true,
      unique: true,
      dot: false,
    }),
  readFile: async (path) => readFile(path),
  stat,
  realpath,
};

const kindOf = (path: string): ArtifactKind =>
  path.endsWith('.js') || path.endsWith('.mjs') || path.endsWith('.cjs')
    ? 'js'
    : path.endsWith('.css')
      ? 'css'
      : 'other';

export const discoverArtifacts = async (
  rootInput: string,
  include: readonly string[],
  exclude: readonly string[] = [],
  io: DiscoveryIO = systemDiscoveryIO,
): Promise<readonly ArtifactInput[]> => {
  const root = resolve(rootInput);
  const rootReal = await io.realpath(root);
  const paths = await io.glob(include, { cwd: root, ignore: exclude });
  const result: ArtifactInput[] = [];
  const seen = new Set<string>();
  for (const path of paths.sort()) {
    if (isAbsolute(path) || path.split(/[\\/]/u).includes('..'))
      throw new Error('PATH_TRAVERSAL: artifact path must stay inside root');
    const absolutePath = resolve(root, path);
    const relativePath = relative(root, absolutePath);
    if (relativePath.startsWith(`..${sep}`) || relativePath === '..')
      throw new Error('PATH_TRAVERSAL: artifact path escapes root');
    const info = await io.stat(absolutePath);
    if (!info.isFile() || seen.has(relativePath)) continue;
    const targetReal = await io.realpath(absolutePath);
    if (targetReal !== rootReal && !targetReal.startsWith(`${rootReal}${sep}`))
      throw new Error('PATH_TRAVERSAL: symlink target escapes root');
    seen.add(relativePath);
    result.push({
      path: relativePath.split(sep).join('/'),
      absolutePath,
      kind: kindOf(relativePath),
      bytes: await io.readFile(absolutePath),
    });
  }
  return result;
};
