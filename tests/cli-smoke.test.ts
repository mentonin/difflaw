import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { runBackendCli } from '../apps/backend-cli/src/composition.js';
import { runReaderCli } from '../apps/cli/src/composition.js';

const FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  'fixtures/br-synthetic-constitution',
);

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'difflaw-cli-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function makeIo() {
  const stdout: string[] = [];
  const stderr: string[] = [];
  return {
    stdout,
    stderr,
    io: {
      stdout: (line: string) => stdout.push(line),
      stderr: (line: string) => stderr.push(line),
    },
  };
}

describe('CLI smoke path without network access', () => {
  it('ingests the fixture with difflaw-backend and reads it with difflaw read', async () => {
    const dataDir = join(makeTempDir(), 'data');
    const env = { ...process.env, DIFFLAW_DATA_DIR: dataDir };

    const ingestIo = makeIo();
    const ingestCode = runBackendCli(['node', 'difflaw-backend', 'ingest', FIXTURE_DIR], {
      ...ingestIo.io,
      env,
    });
    expect(ingestCode).toBe(0);
    expect(ingestIo.stderr).toEqual([]);
    expect(ingestIo.stdout).toContain('Ingested: br-synthetic-constitution');
    expect(ingestIo.stdout).toContain(
      'Appended records: legal_instrument=1 text_version=1 coverage_declaration=1',
    );
    expect(ingestIo.stdout).toContain('Instrument: Constituição Sintética de 2026');

    const manifest = JSON.parse(readFileSync(join(FIXTURE_DIR, 'capture.json'), 'utf8')) as {
      capture: { sha256: string };
    };
    expect(existsSync(join(dataDir, 'artefacts', manifest.capture.sha256))).toBe(true);
    expect(existsSync(join(dataDir, 'difflaw.sqlite'))).toBe(true);

    const repeatIo = makeIo();
    expect(
      runBackendCli(['node', 'difflaw-backend', 'ingest', FIXTURE_DIR], {
        ...repeatIo.io,
        env,
      }),
    ).toBe(0);
    expect(repeatIo.stdout).toContain('Already ingested: br-synthetic-constitution');

    const readIo = makeIo();
    const readCode = await runReaderCli(
      ['node', 'difflaw', 'read', 'Constituição Sintética de 2026', '--at', '2026-01-20'],
      { ...readIo.io, env },
    );
    expect(readCode).toBe(0);
    expect(readIo.stderr).toEqual([]);
    expect(readIo.stdout.join('\n')).toBe(
      [
        'Reading: Constituição Sintética de 2026',
        'Query position: 2026-01-20',
        'Derived: Point-in-time view — not authoritative law · Coverage: no gaps declared',
        'Provenance: 1 Official source · 1 assumption · pinned inputs recorded',
        '',
        '[capítulo I da Constituição Sintética de 2026]',
        '  [heading] DOS PRINCÍPIOS FUNDAMENTAIS',
        '  [capítulo I, art. 1º da Constituição Sintética de 2026]',
        '    [paragraph] Esta Constituição Sintética organiza o ordenamento de exemplo.',
        '    [capítulo I, art. 1º, § 1º da Constituição Sintética de 2026]',
        '      [paragraph] Este texto é uma fixture legível e determinística.',
        '    [capítulo I, art. 1º, § 2º da Constituição Sintética de 2026]',
        '      [paragraph] Nenhum dispositivo desta Constituição corresponde a direito vigente.',
        '  [capítulo I, art. 2º da Constituição Sintética de 2026]',
        '    [paragraph] O exemplo contém blocos estruturados e remissões.',
        '    [capítulo I, art. 2º, inciso I da Constituição Sintética de 2026]',
        '      [paragraph] inciso com citação de exemplo;',
        '    [capítulo I, art. 2º, inciso II da Constituição Sintética de 2026]',
        '      [paragraph] inciso com remissão ao Art. 1º;',
        '  [capítulo I, art. 3º da Constituição Sintética de 2026]',
        '    [paragraph] Para ilustrar distinções de bloco, observe-se o seguinte:',
        '    [quote] “A leitura apresentada é derivada e não constitui texto oficial.”',
        '    [table]',
        '      | Bloco | Finalidade |',
        '      | tabela | preservação estrutural |',
        '    [note] Nota de exemplo: bloco de nota preservado.',
        '  [capítulo I, art. 4º da Constituição Sintética de 2026]',
        '    [paragraph] Esta Constituição Sintética entra em vigor em 20 de janeiro de 2026.',
        '[Anexo I da Constituição Sintética de 2026]',
        '  [art. 1º do Anexo I da Constituição Sintética de 2026]',
        '    [paragraph] Este Anexo I integra a Constituição Sintética de 2026.',
      ].join('\n'),
    );

    const beforeIo = makeIo();
    expect(
      await runReaderCli(
        ['node', 'difflaw', 'read', 'Constituição Sintética de 2026', '--at', '2026-01-19'],
        { ...beforeIo.io, env },
      ),
    ).toBe(0);
    expect(beforeIo.stdout).toEqual([
      [
        'Reading: Constituição Sintética de 2026',
        'Query position: 2026-01-19',
        'Derived: Point-in-time view — not authoritative law · Coverage: no gaps declared',
        'Provenance: 1 Official source · 1 assumption · pinned inputs recorded',
        'Status: not yet commenced; no text in force at this Query position',
      ].join('\n'),
    ]);

    const narrowedIo = makeIo();
    expect(
      await runReaderCli(
        ['node', 'difflaw', 'read', 'CS/2026', '--provision', 'art. 2º', '--at', '2026-01-20'],
        { ...narrowedIo.io, env },
      ),
    ).toBe(0);
    expect(narrowedIo.stderr).toEqual([]);
    expect(narrowedIo.stdout.join('\n')).toBe(
      [
        'Reading: Constituição Sintética de 2026 · Scope: capítulo I, art. 2º',
        'Query position: 2026-01-20',
        'Derived: Point-in-time view — not authoritative law · Coverage: no gaps declared',
        'Provenance: 1 Official source · 1 assumption · pinned inputs recorded',
        '',
        '[capítulo I, art. 2º da Constituição Sintética de 2026]',
        '  [paragraph] O exemplo contém blocos estruturados e remissões.',
        '  [capítulo I, art. 2º, inciso I da Constituição Sintética de 2026]',
        '    [paragraph] inciso com citação de exemplo;',
        '  [capítulo I, art. 2º, inciso II da Constituição Sintética de 2026]',
        '    [paragraph] inciso com remissão ao Art. 1º;',
      ].join('\n'),
    );

    const ambiguousIo = makeIo();
    expect(
      await runReaderCli(
        [
          'node',
          'difflaw',
          'read',
          'Constituição Sintética de 2026',
          '--provision',
          'art. 1º',
          '--at',
          '2026-01-20',
        ],
        { ...ambiguousIo.io, env },
      ),
    ).toBe(1);
    expect(ambiguousIo.stderr.join('\n')).toMatch(
      /Ambiguous provision selection "art\. 1º": matches 2 Provisions/,
    );

    const badProvisionFlagIo = makeIo();
    expect(
      await runReaderCli(
        ['node', 'difflaw', 'read', 'Constituição Sintética de 2026', '--provision'],
        { ...badProvisionFlagIo.io, env },
      ),
    ).toBe(1);
    expect(badProvisionFlagIo.stderr.join('\n')).toMatch(
      /Missing reference value after --provision/,
    );

    const missingIo = makeIo();
    expect(
      await runReaderCli(
        ['node', 'difflaw', 'read', 'Constituição Inexistente', '--at', '2026-01-20'],
        { ...missingIo.io, env },
      ),
    ).toBe(1);
    expect(missingIo.stderr.join('\n')).toMatch(/No ingested Legal instrument matches selection/);
  });

  it('rejects malformed commands and invalid fixture directories with clear non-zero errors', () => {
    const dataDir = join(makeTempDir(), 'data');
    const env = { ...process.env, DIFFLAW_DATA_DIR: dataDir };

    const badFixtureIo = makeIo();
    const badFixtureDir = makeTempDir();
    writeFileSync(join(badFixtureDir, 'capture.json'), '{}');
    expect(
      runBackendCli(['node', 'difflaw-backend', 'ingest', badFixtureDir], {
        ...badFixtureIo.io,
        env,
      }),
    ).toBe(1);
    expect(badFixtureIo.stderr.join('\n')).toMatch(/Error:/);
    expect(existsSync(join(dataDir, 'artefacts'))).toBe(false);
    const db = new DatabaseSync(join(dataDir, 'difflaw.sqlite'));
    try {
      expect(db.prepare('SELECT COUNT(*) AS count FROM records').get()).toEqual({ count: 0 });
      expect(db.prepare('SELECT COUNT(*) AS count FROM artefact_captures').get()).toEqual({
        count: 0,
      });
    } finally {
      db.close();
    }

    const helpIo = makeIo();
    expect(runBackendCli(['node', 'difflaw-backend', '--help'], { ...helpIo.io, env })).toBe(0);
    expect(helpIo.stdout.join('\n')).toContain('difflaw-backend ingest <fixture-dir>');
  });
});
