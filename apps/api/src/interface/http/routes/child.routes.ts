import { DOCUMENT_KINDS, type DocumentKind, SaveChildRequestSchema } from '@animtech/shared';
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import type { Authenticate } from '../../../application/use-cases/authenticate.js';
import type {
  AddChildDocument,
  ReadChildDocument,
  RemoveChildDocument,
} from '../../../application/use-cases/child-documents.js';
import type { GetChildFile } from '../../../application/use-cases/get-child-file.js';
import type { ListChildFiles } from '../../../application/use-cases/list-child-files.js';
import type { ListChildren } from '../../../application/use-cases/list-children.js';
import type { SaveChild } from '../../../application/use-cases/save-child.js';
import { MAX_DOCUMENT_BYTES } from '../../../domain/child/child-document.js';
import { isUuid } from '../../validation.js';
import { requireAuth } from '../plugins/auth.js';
import { toChildDocumentItem, toChildFile, toChildListItem, toChildOption } from '../presenters.js';

export interface ChildRoutesDeps {
  listChildren: ListChildren;
  listChildFiles: ListChildFiles;
  getChildFile: GetChildFile;
  saveChild: SaveChild;
  addChildDocument: AddChildDocument;
  readChildDocument: ReadChildDocument;
  removeChildDocument: RemoveChildDocument;
  authenticate: Authenticate;
}

const STATUS: Record<string, number> = {
  FORBIDDEN: 403,
  CHILD_NOT_FOUND: 404,
  DOCUMENT_NOT_FOUND: 404,
  DOCUMENT_TOO_LARGE: 413,
};

const refuse = (reply: FastifyReply, error: string) =>
  reply.code(STATUS[error] ?? 400).send({ error, message: 'Demande refusée' });

const isDocumentKind = (value: unknown): value is DocumentKind =>
  (DOCUMENT_KINDS as readonly unknown[]).includes(value);

function fileNameOf(request: FastifyRequest): string {
  try {
    return decodeURIComponent(String(request.headers['x-file-name'] ?? ''));
  } catch {
    return '';
  }
}

export function childRoutes(deps: ChildRoutesDeps): FastifyPluginAsync {
  return async (app) => {
    app.addHook('preHandler', requireAuth(deps.authenticate));
    app.addContentTypeParser(
      'application/octet-stream',
      { parseAs: 'buffer', bodyLimit: MAX_DOCUMENT_BYTES },
      (_request, body, done) => done(null, body),
    );

    app.get('/children', async () => {
      const today = new Date();
      const children = await deps.listChildren.execute();
      return children.map((c) => toChildOption(c, today));
    });

    app.get('/children/files', async () => {
      const today = new Date();
      const entries = await deps.listChildFiles.execute();
      return entries.map((e) => toChildListItem(e, today));
    });

    app.get<{ Params: { id: string } }>('/children/:id', async (request, reply) => {
      const { id } = request.params;
      const file = isUuid(id) ? await deps.getChildFile.execute(request.user!, id) : null;
      if (!file) return refuse(reply, 'CHILD_NOT_FOUND');
      return reply.header('cache-control', 'private, no-store').send(toChildFile(file, new Date()));
    });

    const save = async (request: FastifyRequest, reply: FastifyReply, childId: string | null) => {
      const body = SaveChildRequestSchema.safeParse(request.body);
      if (!body.success) return refuse(reply, 'INVALID_BODY');
      const result = await deps.saveChild.execute(request.user!, childId, {
        ...body.data,
        birthDate: new Date(`${body.data.birthDate}T00:00:00Z`),
      });
      if (!result.ok) return refuse(reply, result.error);
      return reply.code(childId ? 200 : 201).send(toChildOption(result.value, new Date()));
    };

    app.post('/children', (request, reply) => save(request, reply, null));
    app.put<{ Params: { id: string } }>('/children/:id', async (request, reply) => {
      if (!isUuid(request.params.id)) return refuse(reply, 'CHILD_NOT_FOUND');
      return save(request, reply, request.params.id);
    });

    app.post<{ Params: { id: string }; Querystring: { kind?: string } }>(
      '/children/:id/documents',
      async (request, reply) => {
        const { kind } = request.query;
        if (!isUuid(request.params.id)) return refuse(reply, 'CHILD_NOT_FOUND');
        if (!isDocumentKind(kind) || !Buffer.isBuffer(request.body)) return refuse(reply, 'INVALID_BODY');
        const result = await deps.addChildDocument.execute(request.user!, request.params.id, {
          kind,
          fileName: fileNameOf(request),
          bytes: request.body,
        });
        if (!result.ok) return refuse(reply, result.error);
        return reply.code(201).send(toChildDocumentItem(result.value));
      },
    );

    app.get<{ Params: { id: string; documentId: string } }>(
      '/children/:id/documents/:documentId',
      async (request, reply) => {
        const { id, documentId } = request.params;
        if (!isUuid(id) || !isUuid(documentId)) return refuse(reply, 'DOCUMENT_NOT_FOUND');
        const result = await deps.readChildDocument.execute(request.user!, id, documentId);
        if (!result.ok) return refuse(reply, result.error);
        const { document, bytes } = result.value;
        return reply
          .header('content-type', document.mime)
          .header('cache-control', 'private, no-store')
          .header('x-content-type-options', 'nosniff')
          .header('content-disposition', `inline; filename*=UTF-8''${encodeURIComponent(document.fileName)}`)
          .send(Buffer.from(bytes));
      },
    );

    app.delete<{ Params: { id: string; documentId: string } }>(
      '/children/:id/documents/:documentId',
      async (request, reply) => {
        const { id, documentId } = request.params;
        if (!isUuid(id) || !isUuid(documentId)) return refuse(reply, 'DOCUMENT_NOT_FOUND');
        const result = await deps.removeChildDocument.execute(request.user!, id, documentId);
        if (!result.ok) return refuse(reply, result.error);
        return reply.code(204).send();
      },
    );
  };
}
