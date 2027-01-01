import {
  type ChildDocument,
  type DocumentError,
  type DocumentKind,
  MAX_DOCUMENTS_PER_CHILD,
  createDocument,
} from '../../domain/child/child-document.js';
import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { ChildFileRepository } from '../ports/child-file-repository.js';
import type { Clock } from '../ports/clock.js';
import type { IdGenerator } from '../ports/id-generator.js';

export class AddChildDocument {
  constructor(
    private readonly files: ChildFileRepository,
    private readonly newId: IdGenerator,
    private readonly now: Clock,
  ) {}

  async execute(
    user: User,
    childId: string,
    input: { kind: DocumentKind; fileName: string; bytes: Uint8Array },
  ): Promise<Result<ChildDocument, DocumentError | 'FORBIDDEN' | 'CHILD_NOT_FOUND' | 'TOO_MANY_DOCUMENTS'>> {
    if (user.role !== 'direction') return fail('FORBIDDEN');
    if (!(await this.files.find(childId))) return fail('CHILD_NOT_FOUND');
    if ((await this.files.documents(childId)).length >= MAX_DOCUMENTS_PER_CHILD)
      return fail('TOO_MANY_DOCUMENTS');

    const { bytes, ...rest } = input;
    const document = createDocument(
      { ...rest, id: this.newId(), childId, uploadedBy: user.id, uploadedAt: this.now() },
      bytes,
    );
    if (!document.ok) return document;
    await this.files.addDocument(document.value, bytes);
    return document;
  }
}

export class ReadChildDocument {
  constructor(private readonly files: ChildFileRepository) {}

  async execute(
    user: User,
    childId: string,
    documentId: string,
  ): Promise<Result<{ document: ChildDocument; bytes: Uint8Array }, 'FORBIDDEN' | 'DOCUMENT_NOT_FOUND'>> {
    if (user.role !== 'direction') return fail('FORBIDDEN');
    const found = await this.files.readDocument(childId, documentId);
    return found ? ok(found) : fail('DOCUMENT_NOT_FOUND');
  }
}

export class RemoveChildDocument {
  constructor(private readonly files: ChildFileRepository) {}

  async execute(
    user: User,
    childId: string,
    documentId: string,
  ): Promise<Result<null, 'FORBIDDEN' | 'DOCUMENT_NOT_FOUND'>> {
    if (user.role !== 'direction') return fail('FORBIDDEN');
    return (await this.files.removeDocument(childId, documentId)) ? ok(null) : fail('DOCUMENT_NOT_FOUND');
  }
}
