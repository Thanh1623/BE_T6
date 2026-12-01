import type { Role } from '../constants/roles';

/** Same shape as ncptsp `src/lib/session.ts` CurrentUser. */
export interface CurrentUser {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  team_id: string | null;
  is_team_lead: boolean;
  team2_id: string | null;
}
