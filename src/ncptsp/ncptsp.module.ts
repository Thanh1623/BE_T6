import { Module } from '@nestjs/common';

import { CronSecretGuard } from './cron/cron-secret.guard';
import { CronSpuSummaryController } from './cron/cron-spu-summary.controller';
import { CronSyncController } from './cron/cron-sync.controller';
import { CronVideosController } from './cron/cron-videos.controller';
import { TasksController } from './tasks/tasks.controller';
import { TasksService } from './tasks/tasks.service';

@Module({
  controllers: [
    CronSyncController,
    CronSpuSummaryController,
    CronVideosController,
    TasksController,
  ],
  providers: [CronSecretGuard, TasksService],
})
export class NcptspModule {}
