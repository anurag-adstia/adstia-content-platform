'use server';

import { redirect } from 'next/navigation';

import { cmsAs, storeSession } from '@/lib/cms';
import { safeNextPath } from '@/lib/session-token';

export interface LoginState {
  error?: string;
  email?: string;
}

/** Logs in through Payload and keeps its token in the studio's httpOnly session cookie. */
export async function login(_previous: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  if (!email || !password) return { error: 'Enter your email and password.', email };

  let result;
  try {
    result = await cmsAs().login(email, password);
  } catch {
    return { error: 'The CMS cannot be reached. Try again in a moment.', email };
  }
  if (!result.ok) return { error: result.message, email };

  await storeSession(result);
  redirect(safeNextPath(form.get('next')));
}
