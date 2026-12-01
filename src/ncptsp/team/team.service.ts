import { Injectable } from '@nestjs/common';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import type { TeamPagePayload } from './team.types';

function loadPage(): (
  user: CurrentUser,
  query: Record<string, string>,
) => Promise<TeamPagePayload> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('@ncptsp/core/team') as {
    localTeamPage: (
      user: CurrentUser,
      query: Record<string, string>,
    ) => Promise<TeamPagePayload>;
  };
  return mod.localTeamPage;
}

@Injectable()
export class TeamService {
  pageFor(
    user: CurrentUser,
    query: Record<string, string>,
  ): Promise<TeamPagePayload> {
    return loadPage()(user, query);
  }
}
