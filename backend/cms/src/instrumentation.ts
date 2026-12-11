/**
 * Next.js calls register() once when the server starts. On the Node.js runtime (never during
 * `next build`) it starts the CMS's background work: outbox delivery and scheduled publish
 * (src/background). The CMS must therefore run as an always-on server, not serverless.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NEXT_PHASE === 'phase-production-build') return;
  // off: skip loading Payload at boot, so a cold start does not pay for the background loop.
  if (process.env.BACKGROUND_JOBS === 'off') return;
  if (process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    console.warn(
      '[background] serverless host: background work stops between requests. ' +
        'Run it on an always-on instance and set BACKGROUND_JOBS=off here.',
    );
  }
  const { startBackground } = await import('./background/start');
  await startBackground();
}
