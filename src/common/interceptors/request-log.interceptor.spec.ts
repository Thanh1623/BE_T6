import { of } from 'rxjs';

import {
  isHealthPath,
  RequestLogInterceptor,
} from './request-log.interceptor';

describe('isHealthPath', () => {
  it('matches liveness and readiness only', () => {
    expect(isHealthPath('/api/health')).toBe(true);
    expect(isHealthPath('/api/health/ready')).toBe(true);
    expect(isHealthPath('/api/health?x=1')).toBe(true);
    expect(isHealthPath('/api/me')).toBe(false);
    expect(isHealthPath('/api/cron/sync')).toBe(false);
  });
});

describe('RequestLogInterceptor', () => {
  const interceptor = new RequestLogInterceptor();

  function ctx(url: string, on = jest.fn()) {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', originalUrl: url, url }),
        getResponse: () => ({ on, statusCode: 200 }),
      }),
    };
  }

  it('does not attach finish listener on /api/health', () => {
    const on = jest.fn();
    const next = { handle: jest.fn(() => of(null)) };
    interceptor.intercept(ctx('/api/health', on) as never, next);
    expect(next.handle).toHaveBeenCalled();
    expect(on).not.toHaveBeenCalled();
  });

  it('logs duration on finish for other routes', () => {
    const on = jest.fn();
    const next = { handle: jest.fn(() => of(null)) };
    interceptor.intercept(ctx('/api/me', on) as never, next);
    expect(on).toHaveBeenCalledWith('finish', expect.any(Function));
  });
});
