import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { SpuService } from './spu.service';

jest.mock('@ncptsp/core/spu', () => ({
  localSpuPage: jest.fn(
    async (_user: CurrentUser, query: Record<string, string>) => ({
      q: query.q ?? '',
    }),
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

describe('SpuService', () => {
  it('pageFor returns the core loader payload', async () => {
    const actualResult = await new SpuService().pageFor(user, { q: 'nhan' });
    expect(actualResult).toEqual({ q: 'nhan' });
  });
});
