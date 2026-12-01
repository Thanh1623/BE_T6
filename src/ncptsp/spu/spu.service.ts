import { Injectable } from '@nestjs/common';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import type { SpuPagePayload } from './spu.types';

function loadPage(): (
  user: CurrentUser,
  query: Record<string, string>,
) => Promise<SpuPagePayload> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('@ncptsp/core/spu') as {
    localSpuPage: (
      user: CurrentUser,
      query: Record<string, string>,
    ) => Promise<SpuPagePayload>;
  };
  return mod.localSpuPage;
}

@Injectable()
export class SpuService {
  pageFor(
    user: CurrentUser,
    query: Record<string, string>,
  ): Promise<SpuPagePayload> {
    return loadPage()(user, query);
  }
}
