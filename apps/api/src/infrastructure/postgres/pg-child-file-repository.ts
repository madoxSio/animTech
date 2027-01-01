import type pg from 'pg';
import type { ChildFileRepository, ChildFileSummary } from '../../application/ports/child-file-repository.js';
import type { Child } from '../../domain/child/child.js';
import type { ChildDocument, DocumentKind, DocumentMime } from '../../domain/child/child-document.js';
import { type ChildRecord, EMPTY_RECORD } from '../../domain/child/child-record.js';

interface FileRow {
  id: string;
  first_name: string;
  last_name: string;
  birth_date: string;
  data: ChildRecord | null;
}

interface DocumentRow {
  id: string;
  child_id: string;
  kind: DocumentKind;
  file_name: string;
  mime: DocumentMime;
  size: number;
  uploaded_by: string;
  uploaded_at: Date;
}

const FILE_COLUMNS = 'c.id, c.first_name, c.last_name, c.birth_date::text, r.data';
const DOCUMENT_COLUMNS = 'id, child_id, kind, file_name, mime, size, uploaded_by, uploaded_at';

const toFile = (r: FileRow): { child: Child; record: ChildRecord } => ({
  child: {
    id: r.id,
    firstName: r.first_name,
    lastName: r.last_name,
    birthDate: new Date(`${r.birth_date}T00:00:00Z`),
  },
  record: r.data ?? EMPTY_RECORD,
});

const toDocument = (r: DocumentRow): ChildDocument => ({
  id: r.id,
  childId: r.child_id,
  kind: r.kind,
  fileName: r.file_name,
  mime: r.mime,
  size: r.size,
  uploadedBy: r.uploaded_by,
  uploadedAt: r.uploaded_at,
});

export class PgChildFileRepository implements ChildFileRepository {
  constructor(private readonly pool: pg.Pool) {}

  async list(): Promise<ChildFileSummary[]> {
    const { rows } = await this.pool.query<FileRow & { kinds: DocumentKind[] }>(
      `SELECT ${FILE_COLUMNS},
              ARRAY(SELECT DISTINCT d.kind FROM child_documents d WHERE d.child_id = c.id) AS kinds
       FROM children c LEFT JOIN child_records r ON r.child_id = c.id
       ORDER BY c.last_name, c.first_name`,
    );
    return rows.map((r) => ({ ...toFile(r), documentKinds: r.kinds }));
  }

  async find(childId: string) {
    const { rows } = await this.pool.query<FileRow>(
      `SELECT ${FILE_COLUMNS} FROM children c LEFT JOIN child_records r ON r.child_id = c.id WHERE c.id = $1`,
      [childId],
    );
    return rows[0] ? toFile(rows[0]) : null;
  }

  async save(child: Child, record: ChildRecord, by: string, at: Date): Promise<void> {
    await this.pool.query(
      `WITH saved AS (
         INSERT INTO children (id, first_name, last_name, birth_date) VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO UPDATE SET first_name = $2, last_name = $3, birth_date = $4
         RETURNING id
       )
       INSERT INTO child_records (child_id, data, updated_by, updated_at)
       SELECT id, $5, $6, $7 FROM saved
       ON CONFLICT (child_id) DO UPDATE SET data = $5, updated_by = $6, updated_at = $7`,
      [
        child.id,
        child.firstName,
        child.lastName,
        child.birthDate.toISOString().slice(0, 10),
        JSON.stringify(record),
        by,
        at,
      ],
    );
  }

  async documents(childId: string): Promise<ChildDocument[]> {
    const { rows } = await this.pool.query<DocumentRow>(
      `SELECT ${DOCUMENT_COLUMNS} FROM child_documents WHERE child_id = $1 ORDER BY uploaded_at`,
      [childId],
    );
    return rows.map(toDocument);
  }

  async addDocument(d: ChildDocument, bytes: Uint8Array): Promise<void> {
    await this.pool.query(
      `INSERT INTO child_documents (${DOCUMENT_COLUMNS}, data) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [d.id, d.childId, d.kind, d.fileName, d.mime, d.size, d.uploadedBy, d.uploadedAt, Buffer.from(bytes)],
    );
  }

  async readDocument(childId: string, documentId: string) {
    const { rows } = await this.pool.query<DocumentRow & { data: Buffer }>(
      `SELECT ${DOCUMENT_COLUMNS}, data FROM child_documents WHERE child_id = $1 AND id = $2`,
      [childId, documentId],
    );
    return rows[0] ? { document: toDocument(rows[0]), bytes: rows[0].data } : null;
  }

  async removeDocument(childId: string, documentId: string): Promise<boolean> {
    const { rowCount } = await this.pool.query(
      'DELETE FROM child_documents WHERE child_id = $1 AND id = $2',
      [childId, documentId],
    );
    return rowCount === 1;
  }
}
