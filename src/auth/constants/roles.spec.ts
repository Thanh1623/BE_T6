import { normalizeRole, roleLabel } from './roles';

describe('normalizeRole', () => {
  it('maps legacy saobien to rnd', () => {
    expect(normalizeRole('saobien')).toBe('rnd');
  });

  it('passes through current roles', () => {
    expect(normalizeRole('admin')).toBe('admin');
    expect(normalizeRole('media')).toBe('media');
  });
});

describe('roleLabel', () => {
  it('appends team name for rnd', () => {
    expect(roleLabel('rnd', 'Hồng Ngọc')).toBe('R&D · Hồng Ngọc');
  });

  it('keeps other roles as labels', () => {
    expect(roleLabel('admin', 'X')).toBe('Quản lý');
  });
});
