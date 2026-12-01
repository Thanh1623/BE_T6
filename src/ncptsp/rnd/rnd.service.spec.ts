import { NotFoundException } from '@nestjs/common';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { RndService } from './rnd.service';

jest.mock('@ncptsp/core/rnd', () => ({
  localRndStatsPage: jest.fn(async (_u: CurrentUser, q: Record<string, string>) => ({
    month: q.month ?? 'now',
  })),
  localRndTestCodesPage: jest.fn(async () => ({ rows: [] })),
  localRndSettingsPage: jest.fn(async () => ({ options: {} })),
  localRndNewPage: jest.fn(async () => ({ declare: false })),
  localRndWorkspacePage: jest.fn(async () => ({ tables: {} })),
  localRndDashboardPage: jest.fn(async () => ({ view: 'overview' })),
  localRndMilestonePage: jest.fn(async () => ({ stage: 'p0' })),
  localRndKanbanPage: jest.fn(async () => ({ view: 'board' })),
  localRndDetailPage: jest.fn(async (_u: CurrentUser, q: Record<string, string>) =>
    q.id === 'missing' ? { notFound: true } : { id: q.id, notFound: false },
  ),
}));

const user: CurrentUser = {
  id: 'u1',
  email: 'a@x',
  full_name: 'A',
  role: 'admin',
  team_id: null,
  is_team_lead: false,
  team2_id: null,
};

describe('RndService', () => {
  const svc = new RndService();

  it('statsFor returns core payload', async () => {
    expect(await svc.statsFor(user, { month: '2026-10' })).toEqual({
      month: '2026-10',
    });
  });

  it('detailFor throws when product missing', async () => {
    await expect(svc.detailFor(user, { id: 'missing' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('detailFor returns payload', async () => {
    expect(await svc.detailFor(user, { id: 'ok' })).toEqual({
      id: 'ok',
      notFound: false,
    });
  });
});
