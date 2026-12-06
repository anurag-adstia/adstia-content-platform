import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { ENV } from '../../config/config.module';
import type { Env } from '../../config/env';
import { QUEUES } from '../queues';

export interface RunJobsResult {
  message?: string;
  noJobsRemaining?: boolean;
  remainingJobsFromQueried?: number;
}

/** Calls Payload's job runner, which publishes every draft whose scheduled time has come. */
export async function runDueCmsJobs(
  env: Pick<Env, 'CMS_URL' | 'JOBS_RUN_SECRET'>,
  doFetch: typeof fetch = fetch,
): Promise<RunJobsResult> {
  const url = new URL('/api/payload-jobs/run', env.CMS_URL);
  url.searchParams.set('allQueues', 'true');
  url.searchParams.set('limit', '100');
  const response = await doFetch(url, {
    headers: { Authorization: `Bearer ${env.JOBS_RUN_SECRET}` },
    signal: AbortSignal.timeout(60_000),
  });
  const body = (await response.json().catch(() => ({}))) as RunJobsResult;
  if (!response.ok)
    throw new Error(`CMS job run failed with ${response.status}: ${body.message ?? ''}`);
  return body;
}

/**
 * Scheduled publish (design §8.2). Editors schedule in the Payload admin, which queues a job;
 * this repeatable BullMQ job asks the CMS to run due jobs every SCHEDULED_PUBLISH_EVERY_MS.
 * Publishing goes through Payload's hooks, so the outbox then revalidates the site.
 */
@Processor(QUEUES.scheduledPublish)
export class ScheduledPublishProcessor extends WorkerHost implements OnApplicationBootstrap {
  private readonly logger = new Logger(ScheduledPublishProcessor.name);

  constructor(
    @Inject(ENV) private readonly env: Env,
    @InjectQueue(QUEUES.scheduledPublish) private readonly queue: Queue,
  ) {
    super();
  }

  async onApplicationBootstrap() {
    if (!this.env.JOBS_RUN_SECRET) {
      this.logger.warn('JOBS_RUN_SECRET is not set: scheduled publishing is off');
      await this.queue.removeJobScheduler('run-due-cms-jobs');
      return;
    }
    // Idempotent: every worker replica upserts the same scheduler.
    await this.queue.upsertJobScheduler(
      'run-due-cms-jobs',
      { every: this.env.SCHEDULED_PUBLISH_EVERY_MS },
      { name: 'run', opts: { removeOnComplete: 100, removeOnFail: 500 } },
    );
  }

  async process(): Promise<RunJobsResult> {
    const result = await runDueCmsJobs(this.env);
    if (result.remainingJobsFromQueried) {
      this.logger.log(`ran scheduled jobs; ${result.remainingJobsFromQueried} still queued`);
    }
    return result;
  }
}
