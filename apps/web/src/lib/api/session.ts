import 'server-only';
import type { AuthUser } from '@animtech/shared';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { ApiError, serverFetch } from './server';

export const currentUser = cache(async (): Promise<AuthUser> => {
  try {
    return await serverFetch<AuthUser>('/auth/me');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect('/login');
    throw error;
  }
});
