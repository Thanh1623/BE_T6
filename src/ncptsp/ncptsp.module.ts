import { Module } from '@nestjs/common';

import { CronSecretGuard } from './cron/cron-secret.guard';
import { CronSpuSummaryController } from './cron/cron-spu-summary.controller';
import { CronSyncController } from './cron/cron-sync.controller';
import { CronVideosController } from './cron/cron-videos.controller';
import { KpiController } from './kpi/kpi.controller';
import { KpiService } from './kpi/kpi.service';
import { SpuController } from './spu/spu.controller';
import { SpuService } from './spu/spu.service';
import { TasksController } from './tasks/tasks.controller';
import { TasksService } from './tasks/tasks.service';
import { TeamController } from './team/team.controller';
import { TeamService } from './team/team.service';

@Module({
  controllers: [
    CronSyncController,
    CronSpuSummaryController,
    CronVideosController,
    TasksController,
    SpuController,
    KpiController,
    TeamController,
  ],
  providers: [CronSecretGuard, TasksService, SpuService, KpiService, TeamService],
})
export class NcptspModule {}
