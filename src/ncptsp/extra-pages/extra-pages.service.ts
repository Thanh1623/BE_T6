import { Injectable, NotFoundException } from '@nestjs/common';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';
import { corePage } from '../core-page';

process.env.NCPTSP_WORKER = '1';

type ExtraMod = {
  takeRndSource: (
    user: CurrentUser,
    productId: string,
  ) => Promise<{ url: string }>;
  getSalesByChannel: (
    code: string,
    from: string,
    to: string,
  ) => Promise<unknown>;
  loadVideoDetails: (
    ids: string[],
  ) => Promise<Map<string, { title: string; url: string | null; thumb: string | null }>>;
  loadFirstDays: (
    ids: string[],
    days: number,
  ) => Promise<
    Map<
      string,
      { views: number; viewers: number; exact: boolean; unknown?: boolean }
    >
  >;
  saveTiktokChannel: (user: CurrentUser, input: unknown) => Promise<unknown>;
  setupChannels: (token: string, source: string) => Promise<unknown[]>;
  metaTokens: () => { token: string; source: string }[];
};

function extra(): ExtraMod {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@ncptsp/core/extra-pages') as ExtraMod;
}

@Injectable()
export class ExtraPagesService {
  postsFor(user: CurrentUser, query: Record<string, string>) {
    return corePage('extra-pages', 'localPostsPage')(user, query);
  }
  usersFor(user: CurrentUser, query: Record<string, string>) {
    return corePage('extra-pages', 'localUsersPage')(user, query);
  }
  accountFor(user: CurrentUser, query: Record<string, string>) {
    return corePage('extra-pages', 'localAccountPage')(user, query);
  }
  shellFor(user: CurrentUser, query: Record<string, string>) {
    return corePage('extra-pages', 'localShellPage')(user, query);
  }
  rndTabsFor(user: CurrentUser, query: Record<string, string>) {
    return corePage('extra-pages', 'localRndTabsPage')(user, query);
  }
  registerTeamsFor() {
    return corePage('extra-pages', 'localRegisterTeams')(
      {} as CurrentUser,
      {},
    );
  }
  metaAdminFor(user: CurrentUser, query: Record<string, string>) {
    return corePage('extra-pages', 'localMetaAdminPage')(user, query);
  }
  testResultsFor(user: CurrentUser, query: Record<string, string>) {
    return corePage('extra-pages', 'localTestResultsPage')(user, query);
  }

  async sourceFor(user: CurrentUser, productId: string) {
    try {
      return await extra().takeRndSource(user, productId);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (/chưa có link source/i.test(msg)) throw new NotFoundException(msg);
      throw e;
    }
  }

  breakdownFor(code: string, from: string, to: string) {
    return extra().getSalesByChannel(code, from, to);
  }

  async videoDetailsFor(ids: string[]) {
    const m = await extra().loadVideoDetails(ids);
    return Object.fromEntries(m);
  }

  async videoFirstDaysFor(ids: string[], days: number) {
    const m = await extra().loadFirstDays(ids, days);
    return Object.fromEntries(m);
  }

  saveTiktok(user: CurrentUser, input: unknown) {
    return extra().saveTiktokChannel(user, input);
  }

  async setup() {
    const { metaTokens, setupChannels } = extra();
    const tokens = metaTokens();
    if (!tokens.length) {
      throw new Error('Thiếu FB_USER_TOKEN / FB_SYSTEM_TOKEN');
    }
    const accounts = [];
    for (const t of tokens) {
      accounts.push(...(await setupChannels(t.token, t.source)));
    }
    return { accounts };
  }
}
