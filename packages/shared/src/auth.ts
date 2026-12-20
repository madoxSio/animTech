import { z } from 'zod';

export const LoginRequestSchema = z.object({
  email: z.email().transform((e) => e.toLowerCase()),
  password: z.string().min(1),
});
export type LoginRequest = z.input<typeof LoginRequestSchema>;

export type Role = 'animateur' | 'direction';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: Role;
}
