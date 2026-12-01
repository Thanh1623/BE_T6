import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { RndLibraryService } from './rnd-library.service';

jest.mock('@ncptsp/core/rnd-library', () => ({
  localRndLibraryPage: jest.fn(
    async (_user: CurrentUser, query: Record<string, string>) => ({
      empty: false,
      sort: query.sort ?? 'views',
    }),
  ),
}));

const user: CurrentUser = {
  id: 'u1',
  email: 'a@x',
  full_name: 'A',
  role: 'media',
  team_id: null,
  is_team_lead: false,
  team2_id: null,
};

describe('RndLibraryService', () => {
  it('pageFor returns the core loader payload', async () => {
    const actualResult = await new RndLibraryService().pageFor(user, {
      sort: 'published_at',
    });
    expect(actualResult).toEqual({ empty: false, sort: 'published_at' });
  });
});
