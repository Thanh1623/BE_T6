import type { CurrentUser } from '../auth/interfaces/current-user.interface';

type PageFn<T> = (
  user: CurrentUser,
  query: Record<string, string>,
) => Promise<T>;

/** Load a GET page fn from `@ncptsp/core/<pkg>`. */
export function corePage<T>(pkg: string, exportName: string): PageFn<T> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require(`@ncptsp/core/${pkg}`) as Record<string, PageFn<T>>;
  return (user, query) => mod[exportName](user, query);
}
