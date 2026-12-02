import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Allow, IsArray, IsOptional } from 'class-validator';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import type { CurrentUser as AuthUser } from '../../auth/interfaces/current-user.interface';
import { MutService } from './mut.service';

class MutBodyDto {
  @IsArray()
  @IsOptional()
  @Allow()
  args?: unknown[];
}

@ApiTags('mut')
@ApiBearerAuth('bearer')
@Controller('mut')
export class MutController {
  constructor(private readonly mut: MutService) {}

  @Post(':module/:op')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Run a Next server action on Nest',
    description:
      'Body `{ args }`. FormData as `{ $form }`, File as `{ $file }`. Roles stay in the bundled requireActionUser.',
  })
  run(
    @CurrentUser() user: AuthUser,
    @Param('module') _module: string,
    @Param('op') op: string,
    @Body() body: MutBodyDto,
  ) {
    return this.mut.run(user, op, body.args ?? []);
  }
}
