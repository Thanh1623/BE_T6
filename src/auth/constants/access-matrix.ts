import type { Role } from './roles';

/** `@Roles(...ADMIN)` ≡ Next `requireUser(["admin"])` / `requireActionUser(["admin"])`. */
export const ADMIN: Role[] = ['admin'];

/** R&D editors — Next `EDITORS` / `isRndEditor`. */
export const EDITORS: Role[] = ['admin', 'rnd'];

/** SPU / library / test-codes / `/api/rnd/source`. */
export const SPU_READ: Role[] = ['admin', 'rnd', 'media'];

export const KANBAN_READ: Role[] = ['admin', 'rnd', 'design3d'];

/**
 * Page reads (`requireUser`). `undefined` = any authenticated user.
 * Extra filters (`wsKeysFor`, `canSeeProfit`) stay in the service, not RolesGuard.
 */
export const PAGE_ROLES = {
  dashboard: undefined,
  posts: undefined,
  tasks: undefined,
  account: undefined,
  qlhn: undefined,
  samplePush: undefined,
  rndLayout: undefined,
  rndDetail: undefined,
  rndDashboard: undefined,
  rndMilestone: undefined,
  rndWorkspace: undefined,
  kpi: EDITORS,
  team: EDITORS,
  rndStats: EDITORS,
  rndSettings: EDITORS,
  rndNew: EDITORS,
  spu: SPU_READ,
  rndLibrary: SPU_READ,
  rndTestCodes: SPU_READ,
  rndKanban: KANBAN_READ,
  users: ADMIN,
  samplePushOverview: ADMIN,
  rndSource: SPU_READ,
} as const;

/**
 * Mutations (`requireActionUser`). `undefined` = any authenticated user.
 * Team-lead / `canApprove` / `canWork` stay in the service.
 */
export const ACTION_ROLES = {
  accountSelf: undefined,
  gridPrefs: undefined,
  rndChat: undefined,
  rndScore: undefined,
  rndCommercial: undefined,
  rndMediaFlow: undefined,
  rndGrid: undefined,
  channelBreakdown: undefined,
  qlhnSetPushStatus: undefined,
  rndEditors: EDITORS,
  spuWrite: EDITORS,
  samplePush: EDITORS,
  rndLibraryWrite: EDITORS,
  teamPages: EDITORS,
  kpiMedia: EDITORS,
  syncNow: EDITORS,
  testCodes: SPU_READ,
  usersAdmin: ADMIN,
  kpiSettings: ADMIN,
  videoBuild: ADMIN,
  teamAdmin: ADMIN,
  qlhnPushAdmin: ADMIN,
} as const;
