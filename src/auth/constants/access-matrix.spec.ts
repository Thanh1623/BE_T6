import {
  ACTION_ROLES,
  ADMIN,
  EDITORS,
  PAGE_ROLES,
  SPU_READ,
} from './access-matrix';

describe('access matrix', () => {
  it('mirrors requireUser page roles', () => {
    expect(PAGE_ROLES.dashboard).toBeUndefined();
    expect(PAGE_ROLES.kpi).toEqual(EDITORS);
    expect(PAGE_ROLES.spu).toEqual(SPU_READ);
    expect(PAGE_ROLES.users).toEqual(ADMIN);
    expect(PAGE_ROLES.rndKanban).toEqual(['admin', 'rnd', 'design3d']);
  });

  it('mirrors requireActionUser mutation roles', () => {
    expect(ACTION_ROLES.accountSelf).toBeUndefined();
    expect(ACTION_ROLES.rndEditors).toEqual(EDITORS);
    expect(ACTION_ROLES.usersAdmin).toEqual(ADMIN);
    expect(ACTION_ROLES.testCodes).toEqual(SPU_READ);
  });
});
