import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
const COMPILED_FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  'fixtures/br-compiled',
);
const PARTIAL_FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  'fixtures/br-dou-partial',
);
const RETIFICACAO_FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  'fixtures/br-dou-retificacao',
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

function runBackend(args: string[], env: NodeJS.ProcessEnv) {
  const output = makeIo();
  const code = runBackendCli(['node', 'difflaw-backend', ...args], {
    ...output.io,
    env,
  });
  return { code, ...output };
}

function captureIdFrom(stdout: string[]): string {
  const line = stdout.find((entry) => entry.startsWith('Capture: ')) ?? stdout[0] ?? '';
  return line.replace(/^Capture: /, '');
}

describe('CLI smoke path without network access', () => {
  it('captures, validates, inspects findings, appends, and reads the synthetic fixture', async () => {
    const dataDir = join(makeTempDir(), 'data');
    const env = { ...process.env, DIFFLAW_DATA_DIR: dataDir };

    const capture = runBackend(['capture', join(FIXTURE_DIR, 'capture.json')], env);
    expect(capture.code).toBe(0);
    expect(capture.stderr).toEqual([]);
    expect(capture.stdout[0]).toMatch(/^Capture: /);
    const captureId = captureIdFrom(capture.stdout);

    const manifest = JSON.parse(readFileSync(join(FIXTURE_DIR, 'capture.json'), 'utf8')) as {
      capture: { sha256: string };
    };
    expect(existsSync(join(dataDir, 'artefacts', manifest.capture.sha256))).toBe(true);
    expect(existsSync(join(dataDir, 'difflaw.sqlite'))).toBe(true);

    const validate = runBackend(['validate', captureId], env);
    expect(validate.code).toBe(0);
    expect(validate.stderr).toEqual([]);
    expect(validate.stdout).toContain(`Validated: ${captureId}`);
    expect(validate.stdout).toContain(
      'Classification: recognised=true sourceRole=official_publication artefactKind=dou_act_page editorial=publicacao_original_enacted/enacted_text',
    );
    expect(validate.stdout).toContain('Findings: error=0 warning=0 info=0 total=0');

    const findings = runBackend(['findings', captureId], env);
    expect(findings.code).toBe(0);
    expect(findings.stderr).toEqual([]);
    expect(findings.stdout).toEqual(['No findings']);

    const append = runBackend(['append', captureId], env);
    expect(append.code).toBe(0);
    expect(append.stderr).toEqual([]);
    expect(append.stdout).toContain(`Appended: ${captureId}`);
    expect(append.stdout.join('\n')).toContain('text_version=1');
    expect(append.stdout.join('\n')).toContain('legal_instrument=1');

    const repeatCapture = runBackend(['capture', join(FIXTURE_DIR, 'capture.json')], env);
    expect(repeatCapture.code).toBe(0);
    expect(repeatCapture.stdout).toContain(`Already captured: ${captureId}`);

    const repeatValidate = runBackend(['validate', captureId], env);
    expect(repeatValidate.code).toBe(0);
    expect(repeatValidate.stdout).toContain(`Already validated: ${captureId}`);

    const repeatAppend = runBackend(['append', captureId], env);
    expect(repeatAppend.code).toBe(0);
    expect(repeatAppend.stdout).toContain(`Already appended: ${captureId}`);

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

    const missingIo = makeIo();
    expect(
      await runReaderCli(
        ['node', 'difflaw', 'read', 'Constituição Inexistente', '--at', '2026-01-20'],
        { ...missingIo.io, env },
      ),
    ).toBe(1);
    expect(missingIo.stderr.join('\n')).toMatch(/No ingested Legal instrument matches selection/);
  });

  it('handles compiled and partial fixture paths and rejects malformed commands', () => {
    const dataDir = join(makeTempDir(), 'data');
    const env = { ...process.env, DIFFLAW_DATA_DIR: dataDir };

    const compiledCapture = runBackend(
      ['capture', join(COMPILED_FIXTURE_DIR, 'capture.json')],
      env,
    );
    expect(compiledCapture.code).toBe(0);
    const compiledId = captureIdFrom(compiledCapture.stdout);
    const compiledValidate = runBackend(['validate', compiledId], env);
    expect(compiledValidate.code).toBe(0);
    expect(compiledValidate.stdout.join('\n')).toContain(
      'editorial=texto_compilado/official_compiled_text',
    );
    expect(compiledValidate.stdout.join('\n')).toContain('warning=1');
    const compiledFindings = runBackend(['findings', compiledId], env);
    expect(compiledFindings.code).toBe(0);
    expect(compiledFindings.stdout.join('\n')).toContain('V-BR-R11');
    const compiledAppend = runBackend(['append', compiledId], env);
    expect(compiledAppend.code).toBe(1);
    expect(compiledAppend.stderr.join('\n')).toMatch(/no appendable candidate/);

    const partialCapture = runBackend(['capture', join(PARTIAL_FIXTURE_DIR, 'capture.json')], env);
    expect(partialCapture.code).toBe(0);
    const partialId = captureIdFrom(partialCapture.stdout);
    const partialValidate = runBackend(['validate', partialId], env);
    expect(partialValidate.code).toBe(0);
    expect(partialValidate.stdout.join('\n')).toContain('error=0 warning=1 info=0 total=1');
    const partialFindings = runBackend(['findings', partialId], env);
    expect(partialFindings.code).toBe(0);
    expect(partialFindings.stdout.join('\n')).toContain('[adapter] warning T-BR-R18');
    const partialAppend = runBackend(['append', partialId], env);
    expect(partialAppend.code).toBe(0);
    expect(partialAppend.stdout.join('\n')).toContain('text_version=1');

    const db = new DatabaseSync(join(dataDir, 'difflaw.sqlite'));
    try {
      expect(db.prepare('SELECT COUNT(*) AS count FROM source_captures').get()).toEqual({
        count: 2,
      });
      expect(
        db.prepare("SELECT COUNT(*) AS count FROM records WHERE kind = 'legal_change'").get(),
      ).toEqual({ count: 0 });
    } finally {
      db.close();
    }

    expect(runBackend(['ingest', FIXTURE_DIR], env).code).toBe(1);
    expect(runBackend(['capture'], env).code).toBe(1);
    expect(runBackend(['validate', 'missing-capture'], env).code).toBe(1);
    expect(runBackend(['findings', 'missing-capture'], env).code).toBe(1);
    expect(runBackend(['append', 'missing-capture'], env).code).toBe(1);
    expect(runBackend(['capture', join(makeTempDir(), 'missing.json')], env).code).toBe(1);

    const help = runBackend(['--help'], env);
    expect(help.code).toBe(0);
    expect(help.stdout.join('\n')).toContain('difflaw-backend capture <manifest.json>');
    expect(help.stdout.join('\n')).toContain('difflaw-backend validate <capture-id>');
    expect(help.stdout.join('\n')).not.toContain('ingest');
  });
  it('preserves a correction fixture as a distinct capture through the operator CLI', () => {
    const dataDir = join(makeTempDir(), 'data');
    const env = { ...process.env, DIFFLAW_DATA_DIR: dataDir };
    const originalCapture = runBackend(['capture', join(FIXTURE_DIR, 'capture.json')], env);
    expect(originalCapture.code).toBe(0);
    const originalId = captureIdFrom(originalCapture.stdout);
    expect(runBackend(['validate', originalId], env).code).toBe(0);
    expect(runBackend(['append', originalId], env).code).toBe(0);

    const correctionDir = join(makeTempDir(), 'retificacao');
    cpSync(RETIFICACAO_FIXTURE_DIR, correctionDir, { recursive: true });
    const manifestPath = join(correctionDir, 'capture.json');
    writeFileSync(
      manifestPath,
      readFileSync(manifestPath, 'utf8').replaceAll('__ORIGINAL_CAPTURE_ID__', originalId),
    );
    const correctionCapture = runBackend(['capture', manifestPath], env);
    expect(correctionCapture.code).toBe(0);
    const correctionId = captureIdFrom(correctionCapture.stdout);
    expect(correctionId).not.toBe(originalId);

    const validated = runBackend(['validate', correctionId], env);
    expect(validated.code).toBe(0);
    expect(validated.stdout.join('\n')).toContain(
      'Correction: rule=E-BR-R01 classification=non_legal_correction emitsTextVersion=true',
    );
    expect(validated.stdout.join('\n')).toContain(
      'editorial=texto_retificado_oficial/official_correction',
    );
    const appended = runBackend(['append', correctionId], env);
    expect(appended.code).toBe(0);
    expect(appended.stdout.join('\n')).toContain('text_version=1');

    const db = new DatabaseSync(join(dataDir, 'difflaw.sqlite'));
    try {
      expect(
        db
          .prepare("SELECT COUNT(*) AS count FROM records WHERE kind = 'official_correction'")
          .get(),
      ).toEqual({ count: 1 });
      expect(
        db.prepare("SELECT COUNT(*) AS count FROM records WHERE kind = 'text_version'").get(),
      ).toEqual({ count: 2 });
      expect(
        db.prepare("SELECT COUNT(*) AS count FROM records WHERE kind = 'legal_instrument'").get(),
      ).toEqual({ count: 1 });
    } finally {
      db.close();
    }
  });
});
