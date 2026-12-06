import type { HealthStatus } from '@adstia/types';
import config from '@payload-config';
import { getPayload } from 'payload';

export const dynamic = 'force-dynamic';

export async function GET() {
  let database: 'up' | 'down' = 'up';
  try {
    const payload = await getPayload({ config });
    await payload.count({ collection: 'users', overrideAccess: true });
  } catch {
    database = 'down';
  }

  const body: HealthStatus = {
    service: 'cms',
    status: database === 'up' ? 'ok' : 'degraded',
    checks: { database },
    version: process.env.npm_package_version ?? '0.0.0',
    time: new Date().toISOString(),
  };
  return Response.json(body, { status: database === 'up' ? 200 : 503 });
}
