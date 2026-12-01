export type Role = 'admin' | 'rnd' | 'design3d' | 'media';

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Quản lý',
  rnd: 'R&D',
  design3d: 'Thiết kế 3D',
  media: 'Media',
};

export const ROLES = Object.keys(ROLE_LABELS) as Role[];

export const roleLabel = (role: Role, teamName?: string | null): string =>
  role === 'rnd' && teamName
    ? `${ROLE_LABELS.rnd} · ${teamName}`
    : ROLE_LABELS[role];

/** DB value → current role. Legacy `saobien` maps to `rnd` (migration 018). */
export const normalizeRole = (role: string): Role =>
  role === 'saobien' ? 'rnd' : (role as Role);
