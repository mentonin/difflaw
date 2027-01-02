import { createEditorialStatus, type EditorialStatus } from '@difflaw/core';

export const ENACTED_EDITORIAL_STATUS: EditorialStatus = createEditorialStatus({
  localStatus: 'publicacao_original_enacted',
  coreStatus: 'enacted_text',
  sourceLabel: 'Publicação Original',
});

export const COMPILED_EDITORIAL_STATUS: EditorialStatus = createEditorialStatus({
  localStatus: 'texto_compilado',
  coreStatus: 'official_compiled_text',
  sourceLabel: 'Texto Compilado',
});

export const CONSOLIDATED_EDITORIAL_STATUS: EditorialStatus = createEditorialStatus({
  localStatus: 'texto_consolidado_editorial',
  coreStatus: 'official_compiled_text',
  sourceLabel: 'Texto Consolidado',
});

export function editorialStatusForCorrectionKind(kind: string): EditorialStatus {
  if (kind === 'retificacao') {
    return createEditorialStatus({
      localStatus: 'texto_retificado_oficial',
      coreStatus: 'official_correction',
      sourceLabel: 'Retificação',
    });
  }
  if (kind === 'republicacao') {
    return createEditorialStatus({
      localStatus: 'texto_republicado_enacted',
      coreStatus: 'official_correction',
      sourceLabel: 'Republicação',
    });
  }
  return createEditorialStatus({
    localStatus: 'texto_retificado_oficial',
    coreStatus: 'official_correction',
    sourceLabel: kind === 'errata' ? 'Errata' : kind,
  });
}
