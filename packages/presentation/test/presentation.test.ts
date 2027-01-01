import { describe, expect, it } from 'vitest';
import type { ReadPointInTimeResult } from '@difflaw/client-contract';
import { renderPointInTimeReading } from '../src/index.js';

const ordinaryResult: ReadPointInTimeResult = {
  selection: {
    citationLabel: 'Constituição Sintética de 2026',
    renderedCitation: 'Constituição Sintética de 2026',
    scope: 'whole-instrument',
  },
  queryPosition: {
    input: '2026-01-15',
    expandedBoundary: '2026-01-15T00:00:00-03:00',
    assumptions: [
      {
        ruleId: 'T-BR-09',
        adapterId: 'br',
        adapterVersion: '0.1.0',
        description:
          'Date-only Query position 2026-01-15 interpreted in America/Sao_Paulo as the start of that day.',
      },
    ],
  },
  derived: { kind: 'point-in-time-view', nonAuthoritative: true },
  status: { kind: 'in_force', message: null },
  coverage: { status: 'no_gaps_declared' },
  provenance: { officialSourceCount: 1, assumptionCount: 1, pinnedInputsRecorded: true },
  provisions: [
    {
      renderedCitation: 'capítulo I da Constituição Sintética de 2026',
      localKind: 'capitulo',
      label: 'CAPÍTULO I',
      blocks: [{ kind: 'heading', text: 'DOS PRINCÍPIOS FUNDAMENTAIS' }],
      children: [
        {
          renderedCitation: 'capítulo I, art. 3º da Constituição Sintética de 2026',
          localKind: 'artigo',
          label: 'Art. 3º',
          blocks: [
            { kind: 'paragraph', text: 'Para ilustrar distinções de bloco:' },
            { kind: 'quote', text: '“A leitura apresentada é derivada.”' },
            {
              kind: 'table',
              rows: [
                ['Bloco', 'Finalidade'],
                ['tabela', 'preservação estrutural'],
              ],
            },
            { kind: 'note', text: 'Nota de exemplo.' },
          ],
          children: [],
        },
      ],
    },
  ],
};

describe('presentation rendering', () => {
  it('renders the compact non-authoritative header and structured blocks in document order', () => {
    expect(renderPointInTimeReading(ordinaryResult)).toBe(
      [
        'Reading: Constituição Sintética de 2026',
        'Query position: 2026-01-15',
        'Derived: Point-in-time view — not authoritative law · Coverage: no gaps declared',
        'Provenance: 1 Official source · 1 assumption · pinned inputs recorded',
        '',
        '[capítulo I da Constituição Sintética de 2026]',
        '  [heading] DOS PRINCÍPIOS FUNDAMENTAIS',
        '  [capítulo I, art. 3º da Constituição Sintética de 2026]',
        '    [paragraph] Para ilustrar distinções de bloco:',
        '    [quote] “A leitura apresentada é derivada.”',
        '    [table]',
        '      | Bloco | Finalidade |',
        '      | tabela | preservação estrutural |',
        '    [note] Nota de exemplo.',
      ].join('\n'),
    );
  });

  it('renders a not-yet-commenced status without content blocks', () => {
    const result: ReadPointInTimeResult = {
      ...ordinaryResult,
      queryPosition: { ...ordinaryResult.queryPosition, input: '2026-01-14' },
      status: {
        kind: 'not_yet_commenced',
        message: 'not yet commenced; no text in force at this Query position',
      },
      provisions: [],
    };
    expect(renderPointInTimeReading(result)).toBe(
      [
        'Reading: Constituição Sintética de 2026',
        'Query position: 2026-01-14',
        'Derived: Point-in-time view — not authoritative law · Coverage: no gaps declared',
        'Provenance: 1 Official source · 1 assumption · pinned inputs recorded',
        'Status: not yet commenced; no text in force at this Query position',
      ].join('\n'),
    );
  });

  it('pluralizes counts and reflects pinned-input status', () => {
    const result: ReadPointInTimeResult = {
      ...ordinaryResult,
      provenance: { officialSourceCount: 2, assumptionCount: 2, pinnedInputsRecorded: false },
    };
    const rendered = renderPointInTimeReading(result);
    expect(rendered).toContain(
      'Derived: Point-in-time view — not authoritative law · Coverage: no gaps declared',
    );
    expect(rendered).toContain(
      'Provenance: 2 Official sources · 2 assumptions · pinned inputs not recorded',
    );
    expect(rendered).toContain('[paragraph] Para ilustrar distinções de bloco:');
  });
});
