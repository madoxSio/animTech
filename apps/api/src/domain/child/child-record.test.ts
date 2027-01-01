import { describe, expect, it } from 'vitest';
import type { Child } from './child.js';
import { createDocument } from './child-document.js';
import {
  EMPTY_RECORD,
  type Guardian,
  missingItems,
  registerChild,
  withoutAdministrativeData,
} from './child-record.js';

const now = new Date('2027-01-01T10:00:00Z');
const child: Child = {
  id: 'c1',
  firstName: ' Lina ',
  lastName: 'Benali',
  birthDate: new Date('2016-05-10'),
};
const blank: Guardian = {
  lastName: '',
  firstName: '',
  email: '',
  mobilePhone: '',
  homePhone: '',
  address: '',
  postalCode: '',
  city: '',
};
const parent: Guardian = {
  ...blank,
  lastName: 'Benali',
  mobilePhone: '0600000000',
  address: '1 rue Fictive',
};

describe('registerChild', () => {
  it('nettoie les noms et retire les lignes vides', () => {
    const result = registerChild(child, { ...EMPTY_RECORD, guardians: [parent, blank] }, now);
    expect(result.ok && result.value.child.firstName).toBe('Lina');
    expect(result.ok && result.value.record.guardians).toEqual([parent]);
  });

  it('refuse un nom vide, un âge hors limites, un contact sans téléphone', () => {
    expect(registerChild({ ...child, lastName: ' ' }, EMPTY_RECORD, now)).toEqual({
      ok: false,
      error: 'NAME_REQUIRED',
    });
    for (const birthDate of ['2009-01-01', '2026-06-01', '2028-01-01'])
      expect(registerChild({ ...child, birthDate: new Date(birthDate) }, EMPTY_RECORD, now)).toEqual({
        ok: false,
        error: 'AGE_OUT_OF_RANGE',
      });
    const guardians = [{ ...parent, mobilePhone: '' }];
    expect(registerChild(child, { ...EMPTY_RECORD, guardians }, now)).toEqual({
      ok: false,
      error: 'GUARDIAN_INCOMPLETE',
    });
  });
});

describe('dossier', () => {
  it('liste ce qui manque', () => {
    expect(missingItems(EMPTY_RECORD, [])).toContain('guardian');
    const record = { ...EMPTY_RECORD, guardians: [parent] };
    expect(missingItems(record, ['vaccines', 'insurance', 'family_quotient', 'photo'])).toEqual([]);
  });

  it('cache adresse et assurance aux animateurs, garde le téléphone', () => {
    const [guardian] = withoutAdministrativeData({ ...EMPTY_RECORD, guardians: [parent] }).guardians;
    expect(guardian).toMatchObject({ address: '', mobilePhone: '0600000000' });
  });
});

describe('createDocument', () => {
  const input = {
    id: 'd1',
    childId: 'c1',
    kind: 'vaccines' as const,
    fileName: 'vaccins.pdf',
    uploadedBy: 'u1',
    uploadedAt: now,
  };

  it('reconnaît un PDF à son contenu', () => {
    const result = createDocument(input, new TextEncoder().encode('%PDF-1.7'));
    expect(result.ok && result.value.mime).toBe('application/pdf');
  });

  it('refuse un faux PDF, un fichier vide, un fichier trop lourd', () => {
    const errorOf = (bytes: Uint8Array) => {
      const result = createDocument(input, bytes);
      return result.ok ? null : result.error;
    };
    expect(errorOf(new TextEncoder().encode('<script>'))).toBe('DOCUMENT_TYPE_NOT_ALLOWED');
    expect(errorOf(new Uint8Array())).toBe('DOCUMENT_EMPTY');
    expect(errorOf(new Uint8Array(3_000_001))).toBe('DOCUMENT_TOO_LARGE');
  });
});
