import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Allow, IsArray, IsInt, IsOptional, IsString, Min } from 'class-validator';

import { ADMIN, SPU_READ } from '../../auth/constants/access-matrix';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import type { CurrentUser as AuthUser } from '../../auth/interfaces/current-user.interface';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CronSecretGuard } from '../cron/cron-secret.guard';
import { MutService } from '../mut/mut.service';
import { pageQuery, PageQueryDto } from '../page-query.dto';
import { ExtraPagesService } from './extra-pages.service';

class MutArgsDto {
  @IsArray()
  @IsOptional()
  @Allow()
  args?: unknown[];
}

class VideoIdsDto {
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  ids?: string[];
}

class VideoFirstDaysDto extends VideoIdsDto {
  @IsInt()
  @Min(1)
  @IsOptional()
  days?: number;
}

class TiktokSaveDto {
  @Allow() channelId?: string;
  @Allow() displayName?: string;
  @Allow() followerCount?: number | null;
  @Allow() teamId?: string;
  @Allow() openId?: string;
  @Allow() access?: string;
  @Allow() refresh?: string;
  @Allow() expiresIn?: number;
  @Allow() refreshExpiresIn?: number;
  @Allow() scope?: string;
}

@ApiTags('extra-pages')
@ApiBearerAuth('bearer')
@Controller()
export class ExtraPagesController {
  constructor(
    private readonly extra: ExtraPagesService,
    private readonly mut: MutService,
  ) {}

  @Get('posts')
  @ApiOperation({ summary: 'Posts page', description: 'BFF for Next `/posts`.' })
  posts(@CurrentUser() user: AuthUser, @Query() query: PageQueryDto) {
    return this.extra.postsFor(user, pageQuery(query));
  }

  @Get('users')
  @Roles(...ADMIN)
  @ApiOperation({ summary: 'Users page', description: 'BFF for Next `/users`. admin.' })
  users(@CurrentUser() user: AuthUser, @Query() query: PageQueryDto) {
    return this.extra.usersFor(user, pageQuery(query));
  }

  @Get('account')
  @ApiOperation({ summary: 'Account page', description: 'BFF for Next `/account`.' })
  account(@CurrentUser() user: AuthUser, @Query() query: PageQueryDto) {
    return this.extra.accountFor(user, pageQuery(query));
  }

  @Get('shell')
  @ApiOperation({
    summary: 'Dash chrome',
    description: 'BFF for Next dash layout (sync logs, tokens, badges).',
  })
  shell(@CurrentUser() user: AuthUser, @Query() query: PageQueryDto) {
    return this.extra.shellFor(user, pageQuery(query));
  }

  @Get('rnd/tabs')
  @ApiOperation({ summary: 'R&D tab counts', description: 'BFF for Next `/rnd` layout.' })
  rndTabs(@CurrentUser() user: AuthUser, @Query() query: PageQueryDto) {
    return this.extra.rndTabsFor(user, pageQuery(query));
  }

  @Get('rnd/source')
  @Roles(...SPU_READ)
  @ApiOperation({
    summary: 'Take R&D source',
    description: 'Writes source_taken then returns { url }. Query product=uuid.',
  })
  source(@CurrentUser() user: AuthUser, @Query() query: PageQueryDto) {
    const id = query.product ?? '';
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      throw new BadRequestException('Mã sản phẩm không hợp lệ');
    }
    return this.extra.sourceFor(user, id);
  }

  @Get('rnd/test-results')
  @ApiOperation({
    summary: 'Dashboard test results DB',
    description: 'BFF fetch for Next TestResults (computation stays in RSC).',
  })
  testResults(@CurrentUser() user: AuthUser, @Query() query: PageQueryDto) {
    return this.extra.testResultsFor(user, pageQuery(query));
  }

  @Public()
  @Get('register/teams')
  @ApiOperation({ summary: 'Public team list for `/register`.' })
  registerTeams() {
    return this.extra.registerTeamsFor();
  }

  @Public()
  @Post('register')
  @HttpCode(200)
  @ApiOperation({ summary: 'Public self-register (createUser + pending profile).' })
  register(@Body() body: MutArgsDto) {
    return this.mut.run(undefined, 'register', body.args ?? []);
  }

  @Get('team/meta-admin')
  @Roles(...ADMIN)
  @ApiOperation({ summary: 'Meta admin panel', description: 'BFF for `/team` MetaAdmin.' })
  metaAdmin(@CurrentUser() user: AuthUser, @Query() query: PageQueryDto) {
    return this.extra.metaAdminFor(user, pageQuery(query));
  }

  @Get('spu/breakdown')
  @ApiOperation({ summary: 'Sales by channel for an SPU code.' })
  breakdown(@Query() query: PageQueryDto) {
    return this.extra.breakdownFor(query.code ?? '', query.from ?? '', query.to ?? '');
  }

  @Post('spu/video-details')
  @HttpCode(200)
  @Roles(...SPU_READ)
  @ApiOperation({
    summary: 'Post title / link / thumb for SPU drawer',
    description: 'BFF for Next loadVideoDetails when USE_NEST_ALL=1.',
  })
  videoDetails(@Body() body: VideoIdsDto) {
    return this.extra.videoDetailsFor(body.ids ?? []);
  }

  @Post('spu/video-first-days')
  @HttpCode(200)
  @Roles(...SPU_READ)
  @ApiOperation({
    summary: 'Views in first N days per video',
    description: 'BFF for Next loadFirstDays when USE_NEST_ALL=1.',
  })
  videoFirstDays(@Body() body: VideoFirstDaysDto) {
    return this.extra.videoFirstDaysFor(body.ids ?? [], body.days ?? 3);
  }

  @Post('tiktok/save')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Save TikTok channel after Next OAuth callback',
    description: 'Redirect stays on Next; this writes channel + token.',
  })
  tiktokSave(@CurrentUser() user: AuthUser, @Body() body: TiktokSaveDto) {
    return this.extra.saveTiktok(user, body);
  }

  @Public()
  @UseGuards(CronSecretGuard)
  @Post('setup')
  @HttpCode(200)
  @ApiOperation({ summary: 'Discover Meta pages (CRON_SECRET). Mirror Next `/api/setup`.' })
  setup() {
    return this.extra.setup();
  }
}
