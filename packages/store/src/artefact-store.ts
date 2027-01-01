import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface ArtefactStore {
  put(sha256: string, bytes: Uint8Array): void;
  has(sha256: string): boolean;
  read(sha256: string): Uint8Array;
  pathFor(sha256: string): string;
}

export function sha256Hex(input: string | Uint8Array): string {
  return createHash('sha256').update(input).digest('hex');
}

function assertSha256Hex(sha256: string): void {
  if (!/^[0-9a-f]{64}$/.test(sha256)) {
    throw new Error(`Expected a lowercase SHA-256 hex digest: ${sha256}`);
  }
}

export function createFileArtefactStore(artefactsDir: string): ArtefactStore {
  const pathFor = (sha256: string): string => {
    assertSha256Hex(sha256);
    return join(artefactsDir, sha256);
  };

  return {
    pathFor,
    put: (sha256, bytes) => {
      const path = pathFor(sha256);
      if (sha256Hex(bytes) !== sha256) {
        throw new Error(
          `Artefact content hash ${sha256Hex(bytes)} does not match expected ${sha256}`,
        );
      }
      mkdirSync(artefactsDir, { recursive: true });
      try {
        writeFileSync(path, bytes, { flag: 'wx' });
        return;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
          throw error;
        }
      }
      const existing = new Uint8Array(readFileSync(path));
      if (
        sha256Hex(existing) !== sha256 ||
        Buffer.compare(Buffer.from(existing), Buffer.from(bytes)) !== 0
      ) {
        throw new Error(
          `Content-addressed artefact already exists with different bytes: ${sha256}`,
        );
      }
    },
    has: (sha256) => existsSync(pathFor(sha256)),
    read: (sha256) => {
      const bytes = new Uint8Array(readFileSync(pathFor(sha256)));
      if (sha256Hex(bytes) !== sha256) {
        throw new Error(`Artefact bytes do not match content address: ${sha256}`);
      }
      return bytes;
    },
  };
}
