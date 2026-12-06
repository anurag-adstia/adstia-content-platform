import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { loggerModule } from '../config/logger';
import { DatabaseModule } from '../database/database.module';
import { SystemProcessor } from './processors/system.processor';
import { QUEUES } from './queues';

/** Background worker. Outbox, revalidate, sitemap and AI processors are added in later phases. */
@Module({
  imports: [
    ConfigModule,
    loggerModule('worker'),
    DatabaseModule,
    BullModule.forRootAsync({
      inject: [ENV],
      useFactory: (env: Env) => ({
        connection: { url: env.REDIS_URL, maxRetriesPerRequest: null },
        prefix: 'adstia',
      }),
    }),
    BullModule.registerQueue({ name: QUEUES.system }),
  ],
  providers: [SystemProcessor],
})
export class WorkerModule {}
