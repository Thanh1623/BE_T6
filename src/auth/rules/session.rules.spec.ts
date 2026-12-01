import type { CurrentUser } from '../interfaces/current-user.interface';
import { canApprove, canSeeProfit, inTeam, isRndEditor } from './session.rules';

const user = (
  patch: Partial<CurrentUser> & Pick<CurrentUser, 'role'>,
): CurrentUser => ({
  id: 'u1',
  email: 'a@b.c',
  full_name: 'A',
  team_id: null,
  is_team_lead: false,
  team2_id: null,
  ...patch,
});

describe('session helpers', () => {
  it('canSeeProfit only for admin', () => {
    expect(canSeeProfit(user({ role: 'admin' }))).toBe(true);
    expect(canSeeProfit(user({ role: 'rnd' }))).toBe(false);
  });

  it('isRndEditor for admin and rnd', () => {
    expect(isRndEditor(user({ role: 'admin' }))).toBe(true);
    expect(isRndEditor(user({ role: 'rnd' }))).toBe(true);
    expect(isRndEditor(user({ role: 'media' }))).toBe(false);
  });

  it('inTeam matches team_id or team2_id', () => {
    const u = user({ role: 'rnd', team_id: 't1', team2_id: 't2' });
    expect(inTeam(u, 't1')).toBe(true);
    expect(inTeam(u, 't2')).toBe(true);
    expect(inTeam(u, 't3')).toBe(false);
    expect(inTeam(u, null)).toBe(false);
  });

  it('canApprove: admin always; lead of product team; any lead if unassigned', () => {
    expect(canApprove(user({ role: 'admin' }), 't1')).toBe(true);
    expect(
      canApprove(
        user({ role: 'rnd', is_team_lead: true, team_id: 't1' }),
        't1',
      ),
    ).toBe(true);
    expect(
      canApprove(
        user({ role: 'rnd', is_team_lead: true, team_id: 't1' }),
        null,
      ),
    ).toBe(true);
    expect(
      canApprove(
        user({ role: 'rnd', is_team_lead: true, team_id: 't1' }),
        't9',
      ),
    ).toBe(false);
    expect(canApprove(user({ role: 'rnd', team_id: 't1' }), 't1')).toBe(false);
  });
});
