import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { MutService } from './mut.service';

const user: CurrentUser = {
  id: 'u1',
  email: 'a@x',
  full_name: 'A',
  role: 'admin',
  team_id: 't1',
  is_team_lead: true,
  team2_id: null,
};

const saveGridPrefs = jest.fn(async () => undefined);
const boom = jest.fn(async () => {
  throw new Error('Bạn không có quyền thực hiện thao tác này');
});
const go = jest.fn(async () => {
  const err = new Error('NEST_REDIRECT');
  err.name = 'NestRedirect';
  (err as Error & { url: string }).url = '/login?registered=1';
  throw err;
});

jest.mock('@ncptsp/core/mut', () => ({
  mutUserAls: {
    run: (_u: unknown, fn: () => Promise<unknown>) => fn(),
  },
  NestRedirect: class NestRedirect extends Error {
    constructor(readonly url: string) {
      super('NEST_REDIRECT');
      this.name = 'NestRedirect';
    }
  },
  saveGridPrefs: (...args: unknown[]) => saveGridPrefs(...args),
  boom: (...args: unknown[]) => boom(...args),
  go: (...args: unknown[]) => go(...args),
}));

describe('MutService', () => {
  const svc = new MutService();

  it('runs the op and maps void to $ok', async () => {
    await expect(svc.run(user, 'saveGridPrefs', ['grid'])).resolves.toEqual({
      $ok: true,
    });
    expect(saveGridPrefs).toHaveBeenCalledWith('grid');
  });

  it('maps role errors to 403', async () => {
    await expect(svc.run(user, 'boom', [])).rejects.toMatchObject({
      status: 403,
    });
  });

  it('maps NestRedirect to $redirect', async () => {
    await expect(svc.run(user, 'go', [])).resolves.toEqual({
      $redirect: '/login?registered=1',
    });
  });

  it('rejects unknown op names', async () => {
    await expect(svc.run(user, '../x', [])).rejects.toMatchObject({
      status: 404,
    });
  });
});
