import { z } from 'zod';

export const registerInput = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(10).max(200),
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(20).optional(),
});
export type RegisterInput = z.infer<typeof registerInput>;

export const loginInput = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
  /** false: the session cookie ends when the browser closes. */
  remember: z.boolean().default(true),
});
export type LoginInput = z.infer<typeof loginInput>;

export const userDto = z.object({
  id: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  name: z.string(),
  role: z.enum(['CUSTOMER', 'PROVIDER', 'ADMIN']),
  locale: z.string(),
});
export type UserDto = z.infer<typeof userDto>;

export const sessionDto = z.object({ user: userDto, token: z.string() });
export type SessionDto = z.infer<typeof sessionDto>;

export const updateProfileInput = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().max(20).nullable().optional(),
});
export const changePasswordInput = z.object({ current: z.string().min(1).max(200), next: z.string().min(10).max(200) });
export const notificationPrefsInput = z
  .object({ bookings: z.boolean(), reminders: z.boolean(), messages: z.boolean(), payments: z.boolean(), promotions: z.boolean() })
  .partial();
export const deleteAccountInput = z.object({ confirm: z.literal('DELETE') });
export const forgotInput = z.object({ email: z.string().trim().toLowerCase().email() });
export const resetInput = z.object({ token: z.string().min(20).max(200), password: z.string().min(10).max(200) });
