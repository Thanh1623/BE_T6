import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import * as jwt from 'jsonwebtoken';

export interface AccessTokenPayload {
  sub: string;
  role: string;
}

/**
 * Crypto-only — không chạm DB. Access token = JWT tự ký (HS256). Refresh token = chuỗi ngẫu nhiên
 * đối lập (opaque), chỉ lưu bản hash SHA-256 trong DB — token thô không bao giờ nằm trong log/DB.
 */
@Injectable()
export class TokenService {
  constructor(private readonly config: ConfigService) {}

  private secret(): string {
    const s = this.config.get<string>('AUTH_JWT_SECRET');
    if (!s) throw new Error('AUTH_JWT_SECRET chưa đặt');
    return s;
  }

  private accessTtlMin(): number {
    return Number(this.config.get('AUTH_ACCESS_TTL_MIN') ?? 15);
  }

  private refreshTtlDays(): number {
    return Number(this.config.get('AUTH_REFRESH_TTL_DAYS') ?? 30);
  }

  signAccessToken(user: { id: string; role: string }): string {
    return jwt.sign({ sub: user.id, role: user.role }, this.secret(), {
      expiresIn: `${this.accessTtlMin()}m`,
    });
  }

  verifyAccessToken(token: string): AccessTokenPayload | null {
    try {
      const decoded = jwt.verify(token, this.secret());
      if (typeof decoded === 'string' || typeof decoded.sub !== 'string')
        return null;
      return {
        sub: decoded.sub,
        role: typeof decoded.role === 'string' ? decoded.role : '',
      };
    } catch {
      return null;
    }
  }

  newOpaqueToken(): { raw: string; hash: string } {
    const raw = randomBytes(32).toString('hex');
    return { raw, hash: this.hashToken(raw) };
  }

  hashToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex');
  }

  refreshExpiry(): Date {
    return new Date(Date.now() + this.refreshTtlDays() * 24 * 60 * 60 * 1000);
  }

  newFamilyId(): string {
    return randomUUID();
  }
}
