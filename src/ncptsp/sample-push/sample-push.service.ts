import { Injectable } from '@nestjs/common';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { corePage } from '../core-page';
import type { SamplePushPagePayload } from './sample-push.types';

const list = corePage<SamplePushPagePayload>(
  'sample-push',
  'localSamplePushPage',
);
const overview = corePage<SamplePushPagePayload>(
  'sample-push',
  'localSamplePushOverviewPage',
);

@Injectable()
export class SamplePushService {
  pageFor(user: CurrentUser, query: Record<string, string>) {
    return list(user, query);
  }
  overviewFor(user: CurrentUser, query: Record<string, string>) {
    return overview(user, query);
  }
}
