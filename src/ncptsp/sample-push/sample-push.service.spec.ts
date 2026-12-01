import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { SamplePushService } from './sample-push.service';

jest.mock('@ncptsp/core/sample-push', () => ({
  localSamplePushPage: jest.fn(async () => ({ current: 'pending' })),
  localSamplePushOverviewPage: jest.fn(async () => ({ data: { samples: [] } })),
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

describe('SamplePushService', () => {
  const svc = new SamplePushService();

  it('pageFor returns list payload', async () => {
    expect(await svc.pageFor(user, { tab: 'pending' })).toEqual({
      current: 'pending',
    });
  });

  it('overviewFor returns overview payload', async () => {
    expect(await svc.overviewFor(user, {})).toEqual({ data: { samples: [] } });
  });
});
