import { Injectable } from '@nestjs/common';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import type { KpiPagePayload } from './kpi.types';

function loadPage(): (
  user: CurrentUser,
  query: Record<string, string>,
) => Promise<KpiPagePayload> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('@ncptsp/core/kpi') as {
    localKpiPage: (
      user: CurrentUser,
      query: Record<string, string>,
    ) => Promise<KpiPagePayload>;
  };
  return mod.localKpiPage;
}

@Injectable()
export class KpiService {
  pageFor(
    user: CurrentUser,
    query: Record<string, string>,
  ): Promise<KpiPagePayload> {
    return loadPage()(user, query);
  }
}
