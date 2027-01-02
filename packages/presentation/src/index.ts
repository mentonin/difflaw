import type {
  ProvisionView,
  ReadPointInTimeResult,
  ViewContentBlock,
} from '@difflaw/client-contract';

function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}

function blockLines(block: ViewContentBlock, indent: string): string[] {
  if (block.kind === 'table') {
    return [`${indent}[table]`, ...block.rows.map((row) => `${indent}  | ${row.join(' | ')} |`)];
  }
  return [`${indent}[${block.kind}] ${block.text}`];
}

function provisionLines(provision: ProvisionView, depth: number): string[] {
  const indent = '  '.repeat(depth);
  const marker = provision.state === 'retired' ? ' [retired]' : '';
  const lines = [`${indent}[${provision.renderedCitation}]${marker}`];
  for (const block of provision.blocks) {
    lines.push(...blockLines(block, `${indent}  `));
  }
  for (const child of provision.children) {
    lines.push(...provisionLines(child, depth + 1));
  }
  return lines;
}

export function renderPointInTimeReading(result: ReadPointInTimeResult): string {
  const readingHeader =
    result.selection.scope.kind === 'whole-instrument'
      ? `Reading: ${result.selection.renderedCitation}`
      : `Reading: ${result.selection.renderedCitation} · Scope: ${result.selection.scope.renderedCitation}`;
  const lines: string[] = [
    readingHeader,
    `Query position: ${result.queryPosition.input}`,
    `Derived: Point-in-time view — not authoritative law · Coverage: no gaps declared`,
    `Provenance: ${result.provenance.officialSourceCount} Official ${pluralize(
      result.provenance.officialSourceCount,
      'source',
      'sources',
    )} · ${result.provenance.assumptionCount} ${pluralize(
      result.provenance.assumptionCount,
      'assumption',
      'assumptions',
    )} · ${result.provenance.pinnedInputsRecorded ? 'pinned inputs recorded' : 'pinned inputs not recorded'}`,
  ];

  if (result.status.kind === 'not_yet_commenced') {
    lines.push(`Status: ${result.status.message ?? 'not yet commenced'}`);
    return lines.join('\n');
  }

  if (result.provisions.length > 0) {
    lines.push('');
    for (const provision of result.provisions) {
      lines.push(...provisionLines(provision, 0));
    }
  }

  return lines.join('\n');
}
