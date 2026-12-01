import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { KpiService } from './kpi.service';

jest.mock('@ncptsp/core/kpi', () => ({
  localKpiPage: jest.fn(
    async (user: CurrentUser, query: Record<string, string>) => ({
      tab: query.tab ?? 'data',
      isAdmin: user.role === 'admin',
    }),
  ),
}));

const user: CurrentUser = {
  id: 'u1',
  email: 'a@x',
  full_name: 'A',
  role: 'rnd',
  team_id: null,
  is_team_lead: false,
  team2_id: null,
};

describe('KpiService', () => {
  it('pageFor returns the core loader payload', async () => {
    const actualResult = await new KpiService().pageFor(user, { tab: 'win' });
    expect(actualResult).toEqual({ tab: 'win', isAdmin: false });
  });
});
