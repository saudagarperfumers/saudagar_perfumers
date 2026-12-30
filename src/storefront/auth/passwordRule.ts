import { z } from 'zod';

/** The one password rule: sign-up, reset and change password. Supabase Auth enforces the same (configure-auth.mjs). */
export const passwordRule = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .regex(/[A-Za-z]/, 'Add at least one letter.')
  .regex(/[0-9]/, 'Add at least one number.');
