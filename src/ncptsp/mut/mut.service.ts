import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import type { CurrentUser } from '../../auth/interfaces/current-user.interface';

process.env.NCPTSP_WORKER = '1';

type FileBlob = { $file: { name: string; type: string; b64: string } };
type FormBlob = { $form: Record<string, unknown> };

class NestRedirect extends Error {
  constructor(readonly url: string) {
    super('NEST_REDIRECT');
    this.name = 'NestRedirect';
  }
}

type MutMod = Record<string, unknown> & {
  mutUserAls: {
    run: <T>(user: CurrentUser | undefined, fn: () => Promise<T>) => Promise<T>;
  };
  NestRedirect: typeof NestRedirect;
};

function loadMut(): MutMod {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@ncptsp/core/mut') as MutMod;
}

function isFileBlob(v: unknown): v is FileBlob {
  return !!v && typeof v === 'object' && '$file' in v;
}

function isFormBlob(v: unknown): v is FormBlob {
  return !!v && typeof v === 'object' && '$form' in v;
}

function toFile(blob: FileBlob['$file']): File {
  const buf = Buffer.from(blob.b64, 'base64');
  return new File([buf], blob.name, { type: blob.type });
}

function decodeArg(arg: unknown): unknown {
  if (isFormBlob(arg)) {
    const form = new FormData();
    for (const [k, v] of Object.entries(arg.$form)) {
      const values = Array.isArray(v) ? v : [v];
      for (const item of values) {
        if (isFileBlob(item)) form.append(k, toFile(item.$file));
        else if (typeof item === 'string') form.append(k, item);
        else if (item != null) form.append(k, String(item));
      }
    }
    return form;
  }
  if (isFileBlob(arg)) return toFile(arg.$file);
  return arg;
}

function httpFromError(e: unknown): never {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg === 'Chưa đăng nhập') throw new UnauthorizedException(msg);
  if (msg === 'Bạn không có quyền thực hiện thao tác này') {
    throw new ForbiddenException(msg);
  }
  throw new BadRequestException(msg || 'Lỗi không xác định');
}

@Injectable()
export class MutService {
  async run(
    user: CurrentUser | undefined,
    op: string,
    rawArgs: unknown[],
  ): Promise<unknown> {
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(op)) {
      throw new NotFoundException('Không có thao tác này');
    }
    const mod = loadMut();
    const fn = mod[op];
    if (typeof fn !== 'function') throw new NotFoundException('Không có thao tác này');

    const args = rawArgs.map(decodeArg);
    try {
      const result = await mod.mutUserAls.run(user, () =>
        (fn as (...a: unknown[]) => Promise<unknown>)(...args),
      );
      if (result === undefined) return { $ok: true };
      return result;
    } catch (e) {
      const url =
        (e as { url?: string; $redirect?: string })?.url ??
        (e as { $redirect?: string })?.$redirect;
      if (
        (e instanceof Error && (e.name === 'NestRedirect' || e.message === 'NEST_REDIRECT')) ||
        typeof url === 'string'
      ) {
        return { $redirect: url ?? (e as NestRedirect).url };
      }
      httpFromError(e);
    }
  }
}
