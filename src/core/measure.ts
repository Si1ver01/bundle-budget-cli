import { brotliCompress, gzip } from 'node:zlib';
import { promisify } from 'node:util';
import type { ArtifactInput, ArtifactMeasurement, SizeMode } from './types.js';

export interface Compressor {
  readonly compress: (bytes: Uint8Array) => Promise<Uint8Array>;
}
export interface CompressorSet {
  readonly gzip: Compressor;
  readonly brotli: Compressor;
}

const gzipAsync = promisify(gzip);
const brotliAsync = promisify(brotliCompress);
export const systemCompressors: CompressorSet = {
  gzip: { compress: async (bytes) => gzipAsync(bytes) },
  brotli: { compress: async (bytes) => brotliAsync(bytes) },
};

export const measureArtifacts = async (
  inputs: readonly ArtifactInput[],
  mode: SizeMode,
  compressors: CompressorSet = systemCompressors,
): Promise<readonly ArtifactMeasurement[]> => {
  const result: ArtifactMeasurement[] = [];
  for (const input of [...inputs].sort((a, b) => a.path.localeCompare(b.path))) {
    let size = input.bytes.byteLength;
    if (mode === 'gzip') size = (await compressors.gzip.compress(input.bytes)).byteLength;
    if (mode === 'brotli') size = (await compressors.brotli.compress(input.bytes)).byteLength;
    result.push({ path: input.path, kind: input.kind, bytes: input.bytes.byteLength, mode, size });
  }
  return result;
};
