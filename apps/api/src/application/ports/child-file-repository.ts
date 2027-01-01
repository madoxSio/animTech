import type { Child } from '../../domain/child/child.js';
import type { ChildDocument, DocumentKind } from '../../domain/child/child-document.js';
import type { ChildRecord } from '../../domain/child/child-record.js';

export interface ChildFileSummary {
  child: Child;
  record: ChildRecord;
  documentKinds: DocumentKind[];
}

export interface ChildFileRepository {
  list(): Promise<ChildFileSummary[]>;
  find(childId: string): Promise<{ child: Child; record: ChildRecord } | null>;
  save(child: Child, record: ChildRecord, by: string, at: Date): Promise<void>;
  documents(childId: string): Promise<ChildDocument[]>;
  addDocument(document: ChildDocument, bytes: Uint8Array): Promise<void>;
  readDocument(
    childId: string,
    documentId: string,
  ): Promise<{ document: ChildDocument; bytes: Uint8Array } | null>;
  removeDocument(childId: string, documentId: string): Promise<boolean>;
}
