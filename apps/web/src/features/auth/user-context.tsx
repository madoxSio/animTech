'use client';

import type { AuthUser } from '@animtech/shared';
import { type ReactNode, createContext, useContext } from 'react';

const UserContext = createContext<AuthUser | null>(null);

export function UserProvider({ user, children }: { user: AuthUser; children: ReactNode }) {
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}

export function useUser(): AuthUser {
  const user = useContext(UserContext);
  if (!user) throw new Error('useUser doit être utilisé sous <UserProvider>');
  return user;
}
