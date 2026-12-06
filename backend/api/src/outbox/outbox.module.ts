import { createRevalidateClient } from '@adstia/sdk';
import { Module } from '@nestjs/common';
import type { Pool } from 'pg';
import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { DB_POOL } from '../database/database.module';
import { OutboxPoller } from './outbox.poller';
import { OutboxService } from './outbox.service';

/** Delivers outbox events to the web app as signed cache revalidations. */
@Module({
  providers: [
    {
      provide: OutboxService,
      inject: [DB_POOL, ENV],
      useFactory: (pool: Pool, env: Env) =>
        new OutboxService(
          pool,
          createRevalidateClient({
            url: env.WEB_REVALIDATE_URL,
            secret: env.REVALIDATE_SECRET ?? '',
          }),
        ),
    },
    OutboxPoller,
  ],
  exports: [OutboxService],
})
export class OutboxModule {}
