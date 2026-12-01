import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { TeamService } from './team.service';

jest.mock('@ncptsp/core/team', () => ({
  localTeamPage: jest.fn(
    async (user: CurrentUser, query: Record<string, string>) => ({
      t: query.t ?? null,
      isAdmin: user.role === 'admin',
    }),
  ),
}));

const user: CurrentUser = {
  id: 'u1',
  email: 'a@x',
  full_name: 'A',
  role: 'admin',
  team_id: 't1',
  is_team_lead: true,
  team2_id: null,
};

describe('TeamService', () => {
  it('pageFor returns the core loader payload', async () => {
    const actualResult = await new TeamService().pageFor(user, { t: 't1' });
    expect(actualResult).toEqual({ t: 't1', isAdmin: true });
  });
});
