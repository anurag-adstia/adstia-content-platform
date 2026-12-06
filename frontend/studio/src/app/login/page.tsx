import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { getEditor } from '@/lib/cms';
import { safeNextPath } from '@/lib/session-token';

import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Sign in' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const next = safeNextPath((await searchParams).next);
  if (await getEditor()) redirect(next);
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold text-slate-900">Adstia Studio</h1>
        <p className="mb-6 text-sm text-slate-500">Sign in with your CMS account.</p>
        <LoginForm next={next} />
      </div>
    </main>
  );
}
