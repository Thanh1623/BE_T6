import { Injectable } from '@nestjs/common';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import type { TaskQueueGroup, TasksPayload } from './tasks.types';

export function queueTotal(groups: TaskQueueGroup[]): number {
  return groups.reduce(
    (n, group) => n + (group.passive ? 0 : group.items.length),
    0,
  );
}

function loadMyQueue(): (user: CurrentUser) => Promise<TaskQueueGroup[]> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('@ncptsp/core/tasks') as {
    myQueue: (user: CurrentUser) => Promise<TaskQueueGroup[]>;
  };
  return mod.myQueue;
}

@Injectable()
export class TasksService {
  async queueFor(user: CurrentUser): Promise<TasksPayload> {
    const groups = await loadMyQueue()(user);
    return { groups, total: queueTotal(groups) };
  }
}
