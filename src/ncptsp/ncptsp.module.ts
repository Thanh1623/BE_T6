import { Module } from '@nestjs/common';

import { CronSecretGuard } from './cron/cron-secret.guard';
import { CronSpuSummaryController } from './cron/cron-spu-summary.controller';
import { CronSyncController } from './cron/cron-sync.controller';
import { CronVideosController } from './cron/cron-videos.controller';
import { KpiController } from './kpi/kpi.controller';
import { KpiService } from './kpi/kpi.service';
import { QlhnController } from './qlhn/qlhn.controller';
import { QlhnService } from './qlhn/qlhn.service';
import { RndLibraryController } from './rnd-library/rnd-library.controller';
import { RndLibraryService } from './rnd-library/rnd-library.service';
import { RndController } from './rnd/rnd.controller';
import { RndService } from './rnd/rnd.service';
import { SamplePushController } from './sample-push/sample-push.controller';
import { SamplePushService } from './sample-push/sample-push.service';
import { SpuController } from './spu/spu.controller';
import { SpuService } from './spu/spu.service';
import { TasksController } from './tasks/tasks.controller';
import { TasksService } from './tasks/tasks.service';
import { ExtraPagesController } from './extra-pages/extra-pages.controller';
import { ExtraPagesService } from './extra-pages/extra-pages.service';
import { MutController } from './mut/mut.controller';
import { MutService } from './mut/mut.service';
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
    QlhnController,
    RndController,
    RndLibraryController,
    SamplePushController,
    ExtraPagesController,
    MutController,
  ],
  providers: [
    CronSecretGuard,
    TasksService,
    SpuService,
    KpiService,
    TeamService,
    QlhnService,
    RndService,
    RndLibraryService,
    SamplePushService,
    ExtraPagesService,
    MutService,
  ],
})
export class NcptspModule {}
