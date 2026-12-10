/**
 * Next.js calls register() once when the server starts. On the Node.js runtime (never during
 * `next build`) it starts the CMS's background work: outbox delivery and scheduled publish
 * (src/background). The CMS must therefore run as an always-on server, not serverless.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NEXT_PHASE === 'phase-production-build') return;
  const { startBackground } = await import('./background/start');
  await startBackground();
}
