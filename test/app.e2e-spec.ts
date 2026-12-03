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
import { QlhnService } from '../src/ncptsp/qlhn/qlhn.service';
import type { QlhnPagePayload } from '../src/ncptsp/qlhn/qlhn.types';
import { RndLibraryService } from '../src/ncptsp/rnd-library/rnd-library.service';
import type { RndLibraryPagePayload } from '../src/ncptsp/rnd-library/rnd-library.types';
import { RndService } from '../src/ncptsp/rnd/rnd.service';
import type { RndPagePayload } from '../src/ncptsp/rnd/rnd.types';
import { SamplePushService } from '../src/ncptsp/sample-push/sample-push.service';
import type { SamplePushPagePayload } from '../src/ncptsp/sample-push/sample-push.types';
import { ExtraPagesService } from '../src/ncptsp/extra-pages/extra-pages.service';
import { HealthService } from '../src/health/health.service';
import { MutService } from '../src/ncptsp/mut/mut.service';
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
const emptyQlhn: QlhnPagePayload = { empty: true };
const emptyRnd: RndPagePayload = { view: 'overview' };
const emptyLibrary: RndLibraryPagePayload = { empty: true };
const emptyPush: SamplePushPagePayload = { current: 'pending' };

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
      .overrideProvider(HealthService)
      .useValue({
        ready: (): Promise<{ status: 'ok' }> => Promise.resolve({ status: 'ok' }),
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
      .overrideProvider(QlhnService)
      .useValue({
        pageFor: (): Promise<QlhnPagePayload> => Promise.resolve(emptyQlhn),
        linesFor: (): Promise<unknown[]> => Promise.resolve([]),
        warmFor: (): Promise<{ ok: true }> => Promise.resolve({ ok: true }),
      })
      .overrideProvider(RndService)
      .useValue({
        statsFor: (): Promise<RndPagePayload> => Promise.resolve(emptyRnd),
        testCodesFor: (): Promise<RndPagePayload> => Promise.resolve(emptyRnd),
        settingsFor: (): Promise<RndPagePayload> => Promise.resolve(emptyRnd),
        newFor: (): Promise<RndPagePayload> => Promise.resolve(emptyRnd),
        workspaceFor: (): Promise<RndPagePayload> => Promise.resolve(emptyRnd),
        dashboardFor: (): Promise<RndPagePayload> => Promise.resolve(emptyRnd),
        milestoneFor: (): Promise<RndPagePayload> => Promise.resolve(emptyRnd),
        kanbanFor: (): Promise<RndPagePayload> => Promise.resolve(emptyRnd),
        detailFor: (): Promise<RndPagePayload> => Promise.resolve(emptyRnd),
      })
      .overrideProvider(RndLibraryService)
      .useValue({
        pageFor: (): Promise<RndLibraryPagePayload> =>
          Promise.resolve(emptyLibrary),
      })
      .overrideProvider(SamplePushService)
      .useValue({
        pageFor: (): Promise<SamplePushPagePayload> =>
          Promise.resolve(emptyPush),
        overviewFor: (): Promise<SamplePushPagePayload> =>
          Promise.resolve(emptyPush),
      })
      .overrideProvider(ExtraPagesService)
      .useValue({
        postsFor: () => Promise.resolve({ posts: [] }),
        usersFor: () => Promise.resolve({ users: [] }),
        accountFor: () => Promise.resolve({ fullName: 'Admin' }),
        shellFor: () => Promise.resolve({ badges: { tasks: 0, saobien: 0 } }),
        rndTabsFor: () => Promise.resolve({ counts: {} }),
        registerTeamsFor: () => Promise.resolve({ teams: [] }),
        metaAdminFor: () => Promise.resolve({ channels: [] }),
        testResultsFor: () => Promise.resolve({ allEvals: [] }),
        sourceFor: () => Promise.resolve({ url: 'https://x.example' }),
        breakdownFor: () => Promise.resolve([]),
        saveTiktok: () => Promise.resolve({ ok: true, name: 'tt' }),
        setup: () => Promise.resolve({ accounts: [] }),
      })
      .overrideProvider(MutService)
      .useValue({
        run: () => Promise.resolve({ $ok: true }),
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

  it('GET /api/health/ready is public', () => {
    return request(server)
      .get('/api/health/ready')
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

  it('GET /api/qlhn without token → 401', () => {
    return request(server).get('/api/qlhn').expect(401);
  });

  it('GET /api/qlhn as admin → 200', () => {
    return request(server)
      .get('/api/qlhn')
      .set('Authorization', 'Bearer admin-token')
      .expect(200)
      .expect(emptyQlhn);
  });

  it('GET /api/qlhn/lines as admin → 200', () => {
    return request(server)
      .get('/api/qlhn/lines')
      .set('Authorization', 'Bearer admin-token')
      .expect(200)
      .expect([]);
  });

  it('GET /api/qlhn/warm as admin → 200', () => {
    return request(server)
      .get('/api/qlhn/warm')
      .set('Authorization', 'Bearer admin-token')
      .expect(200)
      .expect({ ok: true });
  });

  it('GET /api/rnd/stats as media → 403', () => {
    return request(server)
      .get('/api/rnd/stats')
      .set('Authorization', 'Bearer media-token')
      .expect(403);
  });

  it('GET /api/rnd/dashboard as media → 200', () => {
    return request(server)
      .get('/api/rnd/dashboard')
      .set('Authorization', 'Bearer media-token')
      .expect(200)
      .expect(emptyRnd);
  });

  it('GET /api/rnd-library as media → 200', () => {
    return request(server)
      .get('/api/rnd-library')
      .set('Authorization', 'Bearer media-token')
      .expect(200)
      .expect(emptyLibrary);
  });

  it('GET /api/sample-push/overview as media → 403', () => {
    return request(server)
      .get('/api/sample-push/overview')
      .set('Authorization', 'Bearer media-token')
      .expect(403);
  });

  it('GET /api/sample-push as media → 200', () => {
    return request(server)
      .get('/api/sample-push')
      .set('Authorization', 'Bearer media-token')
      .expect(200)
      .expect(emptyPush);
  });

  it('GET /api/rnd/kanban as media → 403', () => {
    return request(server)
      .get('/api/rnd/kanban')
      .set('Authorization', 'Bearer media-token')
      .expect(403);
  });

  it('GET /api/rnd/new as media → 403', () => {
    return request(server)
      .get('/api/rnd/new')
      .set('Authorization', 'Bearer media-token')
      .expect(403);
  });

  it('GET /api/rnd/settings as media → 403', () => {
    return request(server)
      .get('/api/rnd/settings')
      .set('Authorization', 'Bearer media-token')
      .expect(403);
  });

  it('GET /api/rnd/test-codes as media → 200', () => {
    return request(server)
      .get('/api/rnd/test-codes')
      .set('Authorization', 'Bearer media-token')
      .expect(200)
      .expect(emptyRnd);
  });

  it('GET /api/rnd/workspace as media → 200', () => {
    return request(server)
      .get('/api/rnd/workspace')
      .set('Authorization', 'Bearer media-token')
      .expect(200)
      .expect(emptyRnd);
  });

  it('GET /api/rnd/milestone as media → 200', () => {
    return request(server)
      .get('/api/rnd/milestone')
      .set('Authorization', 'Bearer media-token')
      .expect(200)
      .expect(emptyRnd);
  });

  it('GET /api/rnd/detail as media → 200', () => {
    return request(server)
      .get('/api/rnd/detail')
      .set('Authorization', 'Bearer media-token')
      .expect(200)
      .expect(emptyRnd);
  });

  it('GET /api/qlhn unknown query → 400', () => {
    return request(server)
      .get('/api/qlhn?foo=1')
      .set('Authorization', 'Bearer admin-token')
      .expect(400);
  });

  it('GET /api/qlhn/lines without token → 401', () => {
    return request(server).get('/api/qlhn/lines').expect(401);
  });

  it('GET /api/posts as media → 200', () => {
    return request(server)
      .get('/api/posts')
      .set('Authorization', 'Bearer media-token')
      .expect(200)
      .expect({ posts: [] });
  });

  it('GET /api/users as media → 403', () => {
    return request(server)
      .get('/api/users')
      .set('Authorization', 'Bearer media-token')
      .expect(403);
  });

  it('GET /api/users as admin → 200', () => {
    return request(server)
      .get('/api/users')
      .set('Authorization', 'Bearer admin-token')
      .expect(200)
      .expect({ users: [] });
  });

  it('GET /api/me/gate without token → 401', () => {
    return request(server).get('/api/me/gate').expect(401);
  });

  it('POST /api/mut/grid/saveGridPrefs as media → 200', () => {
    return request(server)
      .post('/api/mut/GRID_PREFS/saveGridPrefs')
      .set('Authorization', 'Bearer media-token')
      .send({ args: ['grid'] })
      .expect(200)
      .expect({ $ok: true });
  });

  it('GET /api/register/teams is public', () => {
    return request(server)
      .get('/api/register/teams')
      .expect(200)
      .expect({ teams: [] });
  });
});
