import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { ExtraPagesService } from './extra-pages.service';

const user: CurrentUser = {
  id: 'u1',
  email: 'a@x',
  full_name: 'A',
  role: 'admin',
  team_id: 't1',
  is_team_lead: true,
  team2_id: null,
};

jest.mock('@ncptsp/core/extra-pages', () => ({
  localPostsPage: jest.fn(async () => ({ posts: [] })),
  localUsersPage: jest.fn(async () => ({ users: [] })),
  localAccountPage: jest.fn(async () => ({ fullName: 'A' })),
  localShellPage: jest.fn(async () => ({ badges: { tasks: 0, saobien: 0 } })),
  localRndTabsPage: jest.fn(async () => ({ counts: {} })),
  localRegisterTeams: jest.fn(async () => ({ teams: [] })),
  localMetaAdminPage: jest.fn(async () => ({ channels: [] })),
  localTestResultsPage: jest.fn(async () => ({ allEvals: [] })),
  takeRndSource: jest.fn(async () => ({ url: 'https://x.example/s' })),
  getSalesByChannel: jest.fn(async () => []),
  loadVideoDetails: jest.fn(async () => new Map([['v1', { title: 't', url: null, thumb: null }]])),
  loadFirstDays: jest.fn(async () => new Map()),
  saveTiktokChannel: jest.fn(async () => ({ ok: true, name: 'tt' })),
  metaTokens: jest.fn(() => []),
  setupChannels: jest.fn(),
}));

describe('ExtraPagesService', () => {
  const svc = new ExtraPagesService();

  it('postsFor returns the core loader payload', async () => {
    await expect(svc.postsFor(user, { sort: 'views' })).resolves.toEqual({
      posts: [],
    });
  });

  it('sourceFor returns the source url', async () => {
    await expect(
      svc.sourceFor(user, '00000000-0000-4000-8000-000000000001'),
    ).resolves.toEqual({ url: 'https://x.example/s' });
  });

  it('videoDetailsFor returns a plain object', async () => {
    await expect(svc.videoDetailsFor(['v1'])).resolves.toEqual({
      v1: { title: 't', url: null, thumb: null },
    });
  });
});
