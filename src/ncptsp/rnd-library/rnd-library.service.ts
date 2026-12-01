import { Injectable } from '@nestjs/common';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { corePage } from '../core-page';
import type { RndLibraryPagePayload } from './rnd-library.types';

const load = corePage<RndLibraryPagePayload>(
  'rnd-library',
  'localRndLibraryPage',
);

@Injectable()
export class RndLibraryService {
  pageFor(
    user: CurrentUser,
    query: Record<string, string>,
  ): Promise<RndLibraryPagePayload> {
    return load(user, query);
  }
}
