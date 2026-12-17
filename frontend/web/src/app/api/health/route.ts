import type { HealthStatus } from '@adstia/types';

export const dynamic = 'force-dynamic';

export function GET() {
  const body: HealthStatus = {
    service: 'web',
    status: 'ok',
    checks: {},
    version: process.env.npm_package_version ?? '0.0.0',
    time: new Date().toISOString(),
  };
  return Response.json(body);
}
