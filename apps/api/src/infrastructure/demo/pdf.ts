import type { DocumentKind } from '../../domain/child/child-document.js';

const escape = (text: string) => text.replace(/[\\()]/g, '\\$&');

/** Une page A4 de texte : de quoi ouvrir une vraie pièce jointe sans dépendance de plus. */
export function textPdf(title: string, lines: readonly string[]): Buffer {
  const content = [
    'BT /F2 20 Tf 60 770 Td 26 TL',
    `(${escape(title)}) Tj T*`,
    '/F1 12 Tf 20 TL T*',
    ...lines.map((line) => `(${escape(line)}) Tj T*`),
    'ET',
  ].join('\n');
  const font = (name: string) =>
    `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    font('Helvetica'),
    font('Helvetica-Bold'),
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const entries = offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  const size = objects.length + 1;
  pdf += `xref\n0 ${size}\n0000000000 65535 f \n${entries}trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

const TEMPLATES: Record<DocumentKind, { fileName: string; title: string; lines: string[] }> = {
  vaccines: {
    fileName: 'vaccins',
    title: 'Copie du carnet de vaccination',
    lines: [
      'Diphtérie, tétanos, poliomyélite : à jour',
      'Coqueluche : à jour',
      'Rougeole, oreillons, rubéole : 2 doses',
      'Hépatite B : à jour',
    ],
  },
  insurance: {
    fileName: 'assurance',
    title: "Attestation d'assurance extrascolaire",
    lines: [
      'Compagnie : Assurance Exemple',
      'Responsabilité civile et individuelle accident',
      'Année 2026-2027',
    ],
  },
  family_quotient: {
    fileName: 'quotient-familial',
    title: 'Attestation de quotient familial',
    lines: ['Organisme : Caisse Exemple', 'Quotient familial : 742 (montant fictif)'],
  },
  photo: {
    fileName: 'photo-identite',
    title: "Photo d'identité",
    lines: ['Emplacement de la photo : aucune vraie photo dans la démo.'],
  },
};

export function specimen(kind: DocumentKind, childName: string): { fileName: string; bytes: Buffer } {
  const { fileName, title, lines } = TEMPLATES[kind];
  return {
    fileName: `${fileName}-specimen.pdf`,
    bytes: textPdf(title, [
      `Jeune : ${childName}`,
      '',
      ...lines,
      '',
      'SPÉCIMEN - DOCUMENT FICTIF, SANS VALEUR',
    ]),
  };
}
