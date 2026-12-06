import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { QUEUES } from '../queues';

/** Smoke-test queue: proves the worker is connected and consuming. */
@Processor(QUEUES.system)
export class SystemProcessor extends WorkerHost {
  private readonly logger = new Logger(SystemProcessor.name);

  async process(job: Job<{ sentAt?: string }>): Promise<{ receivedAt: string }> {
    this.logger.log(`processed ${job.name} job ${job.id}`);
    return { receivedAt: new Date().toISOString() };
  }
}
