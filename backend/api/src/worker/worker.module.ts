import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { loggerModule } from '../config/logger';
import { DatabaseModule } from '../database/database.module';
import { OutboxModule } from '../outbox/outbox.module';
import { MaintenanceProcessor } from './processors/maintenance.processor';
import { ScheduledPublishProcessor } from './processors/scheduled-publish.processor';
import { SystemProcessor } from './processors/system.processor';
import { QUEUES } from './queues';

/**
 * Background worker: delivers the outbox (cache revalidation), runs scheduled publishes and
 * housekeeping. AI processors arrive in phase 6.
 */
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
    BullModule.registerQueue(
      { name: QUEUES.system },
      { name: QUEUES.scheduledPublish },
      { name: QUEUES.maintenance },
    ),
    OutboxModule,
  ],
  providers: [SystemProcessor, ScheduledPublishProcessor, MaintenanceProcessor],
})
export class WorkerModule {}
