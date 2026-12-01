import { queueTotal } from './tasks.service';
import type { TaskQueueGroup } from './tasks.types';

describe('queueTotal', () => {
  it('counts items and skips passive groups', () => {
    const groups: TaskQueueGroup[] = [
      { title: 'a', items: [{ id: '1', st_code: null, code: null, name: 'n', what: 'w' }] },
      {
        title: 'b',
        passive: true,
        items: [{ id: '2', st_code: null, code: null, name: 'n', what: 'w' }],
      },
      { title: 'c', items: [] },
    ];
    expect(queueTotal(groups)).toBe(1);
  });
});
