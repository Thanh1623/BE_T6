import { ForbiddenException, Injectable } from '@nestjs/common';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { corePage } from '../core-page';
import type { QlhnPagePayload } from './qlhn.types';

const load = corePage<QlhnPagePayload>('qlhn', 'localQlhnPage');

@Injectable()
export class QlhnService {
  async pageFor(
    user: CurrentUser,
    query: Record<string, string>,
  ): Promise<QlhnPagePayload> {
    if (user.role !== 'admin' && !(user.is_team_lead && user.team_id)) {
      throw new ForbiddenException(
        'Bạn không có quyền thực hiện thao tác này',
      );
    }
    return load(user, query);
  }
}
