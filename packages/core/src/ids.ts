export type LegalInstrumentId = string & { readonly __brand: 'LegalInstrumentId' };
export type ProvisionId = string & { readonly __brand: 'ProvisionId' };
export type TextVersionId = string & { readonly __brand: 'TextVersionId' };
export type RecordId = string & { readonly __brand: 'RecordId' };

function assertOpaqueId(value: string, label: string): string {
  if (typeof value !== 'string' || value.trim().length === 0 || value !== value.trim()) {
    throw new Error(`${label} must be a non-empty opaque identifier`);
  }
  return value;
}

export function createLegalInstrumentId(value: string): LegalInstrumentId {
  return assertOpaqueId(value, 'LegalInstrumentId') as LegalInstrumentId;
}

export function createProvisionId(value: string): ProvisionId {
  return assertOpaqueId(value, 'ProvisionId') as ProvisionId;
}

export function createTextVersionId(value: string): TextVersionId {
  return assertOpaqueId(value, 'TextVersionId') as TextVersionId;
}

export function createRecordId(value: string): RecordId {
  return assertOpaqueId(value, 'RecordId') as RecordId;
}

export interface IdMinter {
  legalInstrumentId(): LegalInstrumentId;
  provisionId(): ProvisionId;
  textVersionId(): TextVersionId;
  recordId(): RecordId;
}

interface CryptoRandomSource {
  getRandomValues(array: Uint8Array): Uint8Array;
}

function randomSource(): CryptoRandomSource {
  const source = (globalThis as { crypto?: CryptoRandomSource }).crypto;
  if (!source || typeof source.getRandomValues !== 'function') {
    throw new Error('A cryptographically secure random source is required for identifier minting');
  }
  return source;
}

function uuidV7(): string {
  const bytes = new Uint8Array(16);
  randomSource().getRandomValues(bytes);

  let timestamp = BigInt(Date.now());
  for (let index = 5; index >= 0; index -= 1) {
    bytes[index] = Number(timestamp & 0xffn);
    timestamp >>= 8n;
  }

  bytes[6] = ((bytes[6] as number) & 0x0f) | 0x70;
  bytes[8] = ((bytes[8] as number) & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function createUuidV7Minter(): IdMinter {
  return {
    legalInstrumentId: () => createLegalInstrumentId(uuidV7()),
    provisionId: () => createProvisionId(uuidV7()),
    textVersionId: () => createTextVersionId(uuidV7()),
    recordId: () => createRecordId(uuidV7()),
  };
}
