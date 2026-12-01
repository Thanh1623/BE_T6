import { ForbiddenException } from '@nestjs/common';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { QlhnService } from './qlhn.service';

jest.mock('@ncptsp/core/qlhn', () => ({
  localQlhnPage: jest.fn(
    async (_user: CurrentUser, query: Record<string, string>) => ({
      empty: false,
      team: query.team ?? 'hn',
    }),
  ),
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

  it('pageFor returns the core loader payload for admin', async () => {
    const actualResult = await svc.pageFor(admin, { team: 't1' });
    expect(actualResult).toEqual({ empty: false, team: 't1' });
  });

  it('forbids media without team lead', async () => {
    const media: CurrentUser = { ...admin, role: 'media', id: 'm1' };
    await expect(svc.pageFor(media, {})).rejects.toBeInstanceOf(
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
    expect(actualResult).toEqual({ empty: false, team: 'hn' });
  });
});
