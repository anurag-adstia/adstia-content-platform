import type { DependencyStatus, HealthStatus } from '@adstia/types';
import { Inject, Injectable } from '@nestjs/common';
import type { Redis } from 'ioredis';
import type { Pool } from 'pg';
import { DB_POOL } from '../database/database.module';
import { REDIS } from '../redis/redis.module';

const TIMEOUT_MS = 2_000;

async function probe(check: () => Promise<unknown>): Promise<DependencyStatus> {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      check(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS);
      }),
    ]);
    return 'up';
  } catch {
    return 'down';
  } finally {
    clearTimeout(timer);
  }
}

@Injectable()
export class HealthService {
  constructor(
    @Inject(DB_POOL) private readonly pool: Pick<Pool, 'query'>,
    @Inject(REDIS) private readonly redis: Pick<Redis, 'ping'>,
  ) {}

  async check(): Promise<HealthStatus> {
    const [database, redis] = await Promise.all([
      probe(() => this.pool.query('select 1')),
      probe(() => this.redis.ping()),
    ]);
    const checks = { database, redis };
    return {
      service: 'api',
      status: Object.values(checks).every((s) => s === 'up') ? 'ok' : 'degraded',
      checks,
      version: process.env.npm_package_version ?? '0.0.0',
      time: new Date().toISOString(),
    };
  }
}
