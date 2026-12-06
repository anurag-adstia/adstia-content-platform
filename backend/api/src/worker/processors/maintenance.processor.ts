import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, type OnApplicationBootstrap } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { OutboxService } from '../../outbox/outbox.service';
import { QUEUES } from '../queues';

/** Daily housekeeping: delete delivered outbox rows older than 14 days. */
@Processor(QUEUES.maintenance)
export class MaintenanceProcessor extends WorkerHost implements OnApplicationBootstrap {
  private readonly logger = new Logger(MaintenanceProcessor.name);

  constructor(
    private readonly outbox: OutboxService,
    @InjectQueue(QUEUES.maintenance) private readonly queue: Queue,
  ) {
    super();
  }

  async onApplicationBootstrap() {
    await this.queue.upsertJobScheduler(
      'prune-outbox',
      { pattern: '17 3 * * *' },
      { name: 'prune-outbox', opts: { removeOnComplete: 30, removeOnFail: 100 } },
    );
  }

  async process(): Promise<{ pruned: number }> {
    const pruned = await this.outbox.prune(14);
    this.logger.log(`pruned ${pruned} delivered outbox row(s)`);
    return { pruned };
  }
}
