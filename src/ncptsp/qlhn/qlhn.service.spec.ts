import { ForbiddenException } from '@nestjs/common';
import { localQlhnLines, localQlhnPage } from '@ncptsp/core/qlhn';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { QlhnService } from './qlhn.service';

jest.mock('@ncptsp/core/qlhn', () => ({
  localQlhnPage: jest.fn(
    async (_user: CurrentUser, query: Record<string, string>) => ({
      empty: false,
      team: query.team ?? 'hn',
    }),
  ),
  localQlhnLines: jest.fn(async () => [['2026-01-01']]),
}));

const admin: CurrentUser = {
  id: 'u1',
  email: 'a@x',
  full_name: 'A',
  role: 'admin',
  team_id: null,
  is_team_lead: false,
  team2_id: null,
};

describe('QlhnService', () => {
  const svc = new QlhnService();
  const loadPage = localQlhnPage as jest.MockedFunction<typeof localQlhnPage>;

  it('pageFor returns the core loader payload for admin', async () => {
    const actualResult = await svc.pageFor(admin, { team: 't1' });
    expect(actualResult).toEqual({
      empty: false,
      team: 't1',
    });
  });

  it('forbids media without team lead', async () => {
    const media: CurrentUser = { ...admin, role: 'media', id: 'm1' };
    await expect(svc.pageFor(media, {})).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(svc.linesFor(media, {})).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('allows team lead', async () => {
    const lead: CurrentUser = {
      ...admin,
      role: 'rnd',
      is_team_lead: true,
      team_id: 't1',
    };
    const actualResult = await svc.pageFor(lead, {});
    expect(actualResult).toEqual({
      empty: false,
      team: 'hn',
    });
  });

  it('caches pageFor by team and range', async () => {
    loadPage.mockClear();
    await svc.pageFor(admin, { team: 'c1', from: '2026-01-01' });
    await svc.pageFor(admin, { team: 'c1', from: '2026-01-01' });
    expect(loadPage).toHaveBeenCalledTimes(1);
    await svc.pageFor(admin, { team: 'c2', from: '2026-01-01' });
    expect(loadPage).toHaveBeenCalledTimes(2);
  });

  it('warmFor does not load the page', async () => {
    loadPage.mockClear();
    await expect(svc.warmFor(admin, { team: 'w1' })).resolves.toEqual({
      ok: true,
    });
    expect(loadPage).not.toHaveBeenCalled();
  });

  it('linesFor loads DS đơn hàng without the dashboard payload', async () => {
    loadPage.mockClear();
    const loadLines = localQlhnLines as jest.MockedFunction<typeof localQlhnLines>;
    loadLines.mockClear();
    const actualResult = await svc.linesFor(admin, { team: 't1' });
    expect(actualResult).toEqual([['2026-01-01']]);
    expect(loadPage).not.toHaveBeenCalled();
    expect(loadLines).toHaveBeenCalledTimes(1);
  });
});
