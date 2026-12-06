import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import type { INestApplication } from '@nestjs/common';
import { DB_POOL } from '../database/database.module';
import { REDIS } from '../redis/redis.module';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

async function createApp(deps: { query: () => Promise<unknown>; ping: () => Promise<unknown> }) {
  const moduleRef = await Test.createTestingModule({
    controllers: [HealthController],
    providers: [
      HealthService,
      { provide: DB_POOL, useValue: { query: deps.query } },
      { provide: REDIS, useValue: { ping: deps.ping } },
    ],
  }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  await app.init();
  return app;
}

describe('GET /health', () => {
  let app: INestApplication | undefined;
  afterEach(async () => app?.close());

  it('returns 200 when Postgres and Redis are up', async () => {
    app = await createApp({ query: async () => ({}), ping: async () => 'PONG' });
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body).toMatchObject({
      service: 'api',
      status: 'ok',
      checks: { database: 'up', redis: 'up' },
    });
  });

  it('returns 503 and names the failing dependency', async () => {
    app = await createApp({
      query: async () => ({}),
      ping: async () => {
        throw new Error('connection refused');
      },
    });
    const res = await request(app.getHttpServer()).get('/health').expect(503);
    expect(res.body).toMatchObject({
      status: 'degraded',
      checks: { database: 'up', redis: 'down' },
    });
  });
});
