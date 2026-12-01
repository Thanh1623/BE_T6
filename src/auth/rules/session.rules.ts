import type { CurrentUser } from '../interfaces/current-user.interface';

export const canSeeProfit = (user: CurrentUser): boolean =>
  user.role === 'admin';

export const inTeam = (
  user: Pick<CurrentUser, 'team_id' | 'team2_id'>,
  teamId: string | null,
): boolean => !!teamId && (teamId === user.team_id || teamId === user.team2_id);

/** Approve collection → P0 / Win P5: admin, or lead of the product team (or any lead if unassigned). */
export const canApprove = (
  user: CurrentUser,
  productTeamId: string | null,
): boolean =>
  user.role === 'admin' ||
  (user.is_team_lead && (!productTeamId || inTeam(user, productTeamId)));

export const isRndEditor = (user: CurrentUser): boolean =>
  user.role === 'admin' || user.role === 'rnd';
