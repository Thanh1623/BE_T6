import { Injectable, NotFoundException } from '@nestjs/common';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { corePage } from '../core-page';
import type { RndPagePayload } from './rnd.types';

const stats = corePage<RndPagePayload>('rnd', 'localRndStatsPage');
const testCodes = corePage<RndPagePayload>('rnd', 'localRndTestCodesPage');
const settings = corePage<RndPagePayload>('rnd', 'localRndSettingsPage');
const neu = corePage<RndPagePayload>('rnd', 'localRndNewPage');
const workspace = corePage<RndPagePayload>('rnd', 'localRndWorkspacePage');
const dashboard = corePage<RndPagePayload>('rnd', 'localRndDashboardPage');
const milestone = corePage<RndPagePayload>('rnd', 'localRndMilestonePage');
const kanban = corePage<RndPagePayload>('rnd', 'localRndKanbanPage');
const detail = corePage<RndPagePayload>('rnd', 'localRndDetailPage');

@Injectable()
export class RndService {
  statsFor(user: CurrentUser, query: Record<string, string>) {
    return stats(user, query);
  }
  testCodesFor(user: CurrentUser, query: Record<string, string>) {
    return testCodes(user, query);
  }
  settingsFor(user: CurrentUser, query: Record<string, string>) {
    return settings(user, query);
  }
  newFor(user: CurrentUser, query: Record<string, string>) {
    return neu(user, query);
  }
  workspaceFor(user: CurrentUser, query: Record<string, string>) {
    return workspace(user, query);
  }
  dashboardFor(user: CurrentUser, query: Record<string, string>) {
    return dashboard(user, query);
  }
  milestoneFor(user: CurrentUser, query: Record<string, string>) {
    return milestone(user, query);
  }
  kanbanFor(user: CurrentUser, query: Record<string, string>) {
    return kanban(user, query);
  }
  async detailFor(user: CurrentUser, query: Record<string, string>) {
    const payload = await detail(user, query);
    if (payload.notFound === true) throw new NotFoundException();
    return payload;
  }
}
