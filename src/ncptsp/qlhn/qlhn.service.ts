import { ForbiddenException, Injectable } from '@nestjs/common';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { corePage } from '../core-page';
import type { QlhnPagePayload } from './qlhn.types';

const load = corePage<QlhnPagePayload>('qlhn', 'localQlhnPage');
const loadLines = corePage<unknown>('qlhn', 'localQlhnLinesView');

const PAGE_TTL_MS = 21_600_000;
const PAGE_MAX = 40;
const pages = new Map<string, { exp: number; p: Promise<QlhnPagePayload> }>();

function pageKey(user: CurrentUser, query: Record<string, string>): string {
  return [
    user.role,
    query.team ?? '',
    query.range ?? '',
    query.from ?? '',
    query.to ?? '',
    query.loai ?? '',
  ].join('\0');
}

function cachedPage(
  user: CurrentUser,
  query: Record<string, string>,
  run: () => Promise<QlhnPagePayload>,
): Promise<QlhnPagePayload> {
  const key = pageKey(user, query);
  const now = Date.now();
  const hit = pages.get(key);
  if (hit && now < hit.exp) return hit.p;
  const p = run()
    .then((data) => {
      if (!data || data.empty !== false) pages.delete(key);
      return data;
    })
    .catch((e: unknown) => {
      pages.delete(key);
      throw e;
    });
  pages.set(key, { exp: now + PAGE_TTL_MS, p });
  if (pages.size > PAGE_MAX) {
    for (const [k, v] of pages) if (now >= v.exp) pages.delete(k);
    while (pages.size > PAGE_MAX) {
      const k = pages.keys().next().value;
      if (k === undefined) break;
      pages.delete(k);
    }
  }
  return p;
}

function assertCanRead(user: CurrentUser): void {
  if (user.role !== 'admin' && !(user.is_team_lead && user.team_id)) {
    throw new ForbiddenException('Bạn không có quyền thực hiện thao tác này');
  }
}

@Injectable()
export class QlhnService {
  async pageFor(
    user: CurrentUser,
    query: Record<string, string>,
  ): Promise<QlhnPagePayload> {
    assertCanRead(user);
    return cachedPage(user, query, () => load(user, query));
  }

  async linesFor(
    user: CurrentUser,
    query: Record<string, string>,
  ): Promise<unknown[]> {
    assertCanRead(user);
    const lines = await loadLines(user, query);
    return Array.isArray(lines) ? lines : [];
  }

  /** No-op: hâm nóng nền tranh CPU với trang đang xem (statement timeout). DS đơn ở GET /lines. */
  async warmFor(
    user: CurrentUser,
    _query: Record<string, string>,
  ): Promise<{ ok: true }> {
    assertCanRead(user);
    return { ok: true };
  }
}
