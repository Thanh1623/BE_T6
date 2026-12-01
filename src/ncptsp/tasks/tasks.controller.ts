import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import type { CurrentUser as AuthUser } from '../../auth/interfaces/current-user.interface';
import { TasksService } from './tasks.service';
import type { TasksPayload } from './tasks.types';

@ApiTags('tasks')
@ApiBearerAuth('bearer')
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  @ApiOperation({
    summary: 'My task queue',
    description:
      'Mirror Next `/tasks` page payload from `myQueue(user)`. Any active profile.',
  })
  list(@CurrentUser() user: AuthUser): Promise<TasksPayload> {
    return this.tasks.queueFor(user);
  }
}
