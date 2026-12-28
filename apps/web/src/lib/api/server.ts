import 'server-only';
import { cookies } from 'next/headers';
import { SESSION_COOKIE } from './types';

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`API ${status}`);
  }
}

export async function serverFetch<T>(path: string): Promise<T> {
  const session = (await cookies()).get(SESSION_COOKIE);
  const res = await fetch(`${process.env.API_INTERNAL_URL}/api${path}`, {
    headers: session ? { cookie: `${SESSION_COOKIE}=${session.value}` } : {},
    cache: 'no-store',
  });
  if (!res.ok) throw new ApiError(res.status);
  return (await res.json()) as T;
}
