import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import { AppModule } from '../src/app.module';
import { AuthService } from '../src/auth/services/auth.service';
import type { CurrentUser } from '../src/auth/interfaces/current-user.interface';
import { KpiService } from '../src/ncptsp/kpi/kpi.service';
import type { KpiPagePayload } from '../src/ncptsp/kpi/kpi.types';
import { SpuService } from '../src/ncptsp/spu/spu.service';
import type { SpuPagePayload } from '../src/ncptsp/spu/spu.types';
import { TasksService } from '../src/ncptsp/tasks/tasks.service';
import type { TasksPayload } from '../src/ncptsp/tasks/tasks.types';
import { TeamService } from '../src/ncptsp/team/team.service';
import type { TeamPagePayload } from '../src/ncptsp/team/team.types';

const adminUser: CurrentUser = {
  id: 'u-admin',
  email: 'admin@ncptsp.local',
  full_name: 'Admin',
  role: 'admin',
  team_id: null,
  is_team_lead: false,
  team2_id: null,
};

const mediaUser: CurrentUser = {
  ...adminUser,
  id: 'u-media',
  email: 'media@ncptsp.local',
  full_name: 'Media',
  role: 'media',
};

const emptyQueue: TasksPayload = { groups: [], total: 0 };
const emptySpu: SpuPagePayload = { q: '' };
const emptyKpi: KpiPagePayload = { tab: 'data' };
const emptyTeam: TeamPagePayload = { tab: 'pages' };

function errorMessage(body: unknown): string {
  if (!body || typeof body !== 'object' || !('message' in body)) return '';
  return typeof body.message === 'string' ? body.message : '';
}

describe('Phase 4 auth (e2e)', () => {
  let app: INestApplication;
  let server: App;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AuthService)
      .useValue({
        userFromAccessToken: (token: string): Promise<CurrentUser | null> => {
          if (token === 'admin-token') return Promise.resolve(adminUser);
          if (token === 'media-token') return Promise.resolve(mediaUser);
          return Promise.resolve(null);
        },
      })
      .overrideProvider(TasksService)
      .useValue({
        queueFor: (): Promise<TasksPayload> => Promise.resolve(emptyQueue),
      })
      .overrideProvider(SpuService)
      .useValue({
        pageFor: (): Promise<SpuPagePayload> => Promise.resolve(emptySpu),
      })
      .overrideProvider(KpiService)
      .useValue({
        pageFor: (): Promise<KpiPagePayload> => Promise.resolve(emptyKpi),
      })
      .overrideProvider(TeamService)
      .useValue({
        pageFor: (): Promise<TeamPagePayload> => Promise.resolve(emptyTeam),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
    server = app.getHttpServer() as App;
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health is public', () => {
    return request(server)
      .get('/api/health')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('GET /api/me without token → 401', () => {
    return request(server)
      .get('/api/me')
      .expect(401)
      .expect((res) => {
        expect(errorMessage(res.body)).toBe('Chưa đăng nhập');
      });
  });

  it('GET /api/me with junk token → 401', () => {
    return request(server)
      .get('/api/me')
      .set('Authorization', 'Bearer junk')
      .expect(401);
  });

  it('GET /api/me with valid token → current user', () => {
    return request(server)
      .get('/api/me')
      .set('Authorization', 'Bearer admin-token')
      .expect(200)
      .expect(adminUser);
  });

  it('GET /api/me/admin as media → 403', () => {
    return request(server)
      .get('/api/me/admin')
      .set('Authorization', 'Bearer media-token')
      .expect(403)
      .expect((res) => {
        expect(errorMessage(res.body)).toBe(
          'Bạn không có quyền thực hiện thao tác này',
        );
      });
  });

  it('GET /api/me/admin as admin → 200', () => {
    return request(server)
      .get('/api/me/admin')
      .set('Authorization', 'Bearer admin-token')
      .expect(200)
      .expect(adminUser);
  });

  it('GET /api/tasks without token → 401', () => {
    return request(server)
      .get('/api/tasks')
      .expect(401)
      .expect((res) => {
        expect(errorMessage(res.body)).toBe('Chưa đăng nhập');
      });
  });

  it('GET /api/tasks as media → empty queue payload', () => {
    return request(server)
      .get('/api/tasks')
      .set('Authorization', 'Bearer media-token')
      .expect(200)
      .expect(emptyQueue);
  });

  it('GET /api/spu without token → 401', () => {
    return request(server)
      .get('/api/spu')
      .expect(401)
      .expect((res) => {
        expect(errorMessage(res.body)).toBe('Chưa đăng nhập');
      });
  });

  it('GET /api/spu as media → 200', () => {
    return request(server)
      .get('/api/spu')
      .set('Authorization', 'Bearer media-token')
      .expect(200)
      .expect(emptySpu);
  });

  it('GET /api/kpi as media → 403', () => {
    return request(server)
      .get('/api/kpi')
      .set('Authorization', 'Bearer media-token')
      .expect(403);
  });

  it('GET /api/kpi as admin → 200', () => {
    return request(server)
      .get('/api/kpi')
      .set('Authorization', 'Bearer admin-token')
      .expect(200)
      .expect(emptyKpi);
  });

  it('GET /api/team as media → 403', () => {
    return request(server)
      .get('/api/team')
      .set('Authorization', 'Bearer media-token')
      .expect(403);
  });

  it('GET /api/team as admin → 200', () => {
    return request(server)
      .get('/api/team')
      .set('Authorization', 'Bearer admin-token')
      .expect(200)
      .expect(emptyTeam);
  });
});
