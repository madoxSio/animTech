import 'server-only';
import type { ChildFile } from '@animtech/shared';
import { notFound } from 'next/navigation';
import { ApiError, serverFetch } from '@/lib/api/server';

export async function loadChild(id: string): Promise<ChildFile> {
  try {
    return await serverFetch<ChildFile>(`/children/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
