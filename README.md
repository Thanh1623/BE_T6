# ncptsp-api

Backend NestJS cho **fb-traffic** (repo Next: `../NCPTSP/ncptsp`).

## Auth (Phase 4)

User đăng nhập **Supabase Auth trên Next** — Nest không cấp JWT, không Prisma/bcrypt.

```text
src/auth/
  auth.module.ts
  controllers/     me
  services/        JWT verify + core.profiles
  guards/          SupabaseAuthGuard, RolesGuard
  decorators/      @CurrentUser()
  interfaces/      CurrentUser, AuthenticatedRequest
  constants/       roles, access-matrix
  rules/           canApprove, isRndEditor, canSeeProfit
  utils/           Bearer / sb-*-auth-token
```

- `GET /api/me` — mọi user `core.profiles.is_active` (mirror `requireUser()` / `requireActionUser()` không truyền roles)
- `GET /api/me/admin` — chỉ `admin` (probe `requireActionUser(["admin"])`)
- Header: `Authorization: Bearer <Supabase access_token>` (cookie `sb-*-auth-token` cũng được)
- Sai/thiếu token hoặc tài khoản khoá → **401** `Chưa đăng nhập`
- Sai vai trò → **403** `Bạn không có quyền thực hiện thao tác này`
- `GET /api/health`, `GET /api/health/ready` và `/api/cron/*` không cần user JWT (cron vẫn `Bearer CRON_SECRET`)
- Swagger (non-prod): http://localhost:3001/api/docs — Authorize bằng access token

```bash
# Lấy access_token từ phiên Next / Supabase, rồi:
curl -H "Authorization: Bearer $ACCESS_TOKEN" http://localhost:3001/api/me
curl -H "Authorization: Bearer $ACCESS_TOKEN" http://localhost:3001/api/me/admin
```

Ma trận roles: `src/auth/constants/access-matrix.ts` (cùng mảng roles với Next). Predicate `canApprove` / `isRndEditor` / `canSeeProfit` ở `src/auth/rules/session.rules.ts` — dùng trong service, không nhét vào `RolesGuard`.

## Tasks REST (Phase 5)

Mẫu module: `GET /api/tasks` mirror trang Next `/tasks` (`myQueue` trong `@ncptsp/core/tasks`). Mọi user active. Controller mỏng — không đổi quy tắc.

```bash
curl -H "Authorization: Bearer $ACCESS_TOKEN" http://localhost:3001/api/tasks
```

Next (`.env.local`, mặc định tắt):

```
NEST_API_URL=http://localhost:3001
USE_NEST_TASKS=1
```

Cùng flag cho trang `/tasks` và badge sidebar. So JSON:

```bash
# từ ncptsp, Nest đang chạy :3001
pnpm run tasks:parity
```

Hoặc mở `/tasks?check=1` khi đã đăng nhập. Prod chỉ bật `USE_NEST_TASKS` khi script `ok`.

**DoD Phase 5:** `GET /api/tasks` + flag + `tasks:parity` ≥ 2 vai trò. Cron không đổi.

## Page BFF (Phase 6)

Một `GET` / trang, cùng searchParams với URL Next. Mutation (nhập file, save KPI, gán Page) vẫn ở Next.

| Trang | Nest | Roles | Flag (mặc định tắt) |
|---|---|---|---|
| `/spu` | `GET /api/spu` | admin, rnd, media | `USE_NEST_SPU=1` |
| `/kpi` | `GET /api/kpi` | admin, rnd | `USE_NEST_KPI=1` |
| `/team` | `GET /api/team` | admin, rnd | `USE_NEST_TEAM=1` |

```bash
# từ ncptsp, Nest đang chạy :3001
pnpm run spu:parity
pnpm run kpi:parity
pnpm run team:parity
```

Hoặc mở `/spu?check=2` / `/kpi?check=2` / `/team?check=2` khi đã đăng nhập. Prod bật **từng** flag khi script `ok`. Cron `?check=2` (SQL ↔ legacy) không đổi.

**DoD Phase 6:** 3 GET BFF + 3 flag + 3 script parity ≥ 2 vai trò. GET không ghi. Cron / tasks không đổi.

## Page BFF (Phase 7 — QLHN + R&D)

Cùng pattern Phase 6: 1 GET / trang (workspace: 8 bảng dùng chung `buildWorkspace`), mutation + cron không đổi. Flag mặc định **tắt**. QLHN: admin hoặc trưởng nhóm (team mình); giá vốn chỉ admin (`canSeeProfit`). Qlydonhang lỗi → `qldh: null`.

| Trang | Nest | Roles | Flag |
|---|---|---|---|
| `/qlhn` | `GET /api/qlhn` | admin / team-lead (service) | `USE_NEST_QLHN=1` |
| `/rnd/stats` | `GET /api/rnd/stats` | admin, rnd | `USE_NEST_RND_STATS=1` |
| `/rnd/test-codes` | `GET /api/rnd/test-codes` | admin, rnd, media | `USE_NEST_RND_TEST_CODES=1` |
| `/rnd/settings` | `GET /api/rnd/settings` | admin, rnd | `USE_NEST_RND_SETTINGS=1` |
| `/rnd/new` | `GET /api/rnd/new` | admin, rnd | `USE_NEST_RND_NEW=1` |
| `/rnd-library` | `GET /api/rnd-library` | admin, rnd, media | `USE_NEST_RND_LIBRARY=1` |
| `/sample-push` | `GET /api/sample-push` | mọi user active (`canSeeHandoff`) | `USE_NEST_SAMPLE_PUSH=1` |
| `/sample-push/overview` | `GET /api/sample-push/overview` | admin | `USE_NEST_SAMPLE_PUSH_OVERVIEW=1` |
| `/rnd` workspace + `/api/rnd/workspace` | `GET /api/rnd/workspace` | mọi user (`wsKeysFor`) | `USE_NEST_RND_WORKSPACE=1` |
| `/rnd/dashboard` | `GET /api/rnd/dashboard` | mọi user | `USE_NEST_RND_DASHBOARD=1` |
| `/rnd/milestone` | `GET /api/rnd/milestone` | mọi user | `USE_NEST_RND_MILESTONE=1` |
| `/rnd/kanban` | `GET /api/rnd/kanban` | admin, rnd, design3d | `USE_NEST_RND_KANBAN=1` |
| `/rnd/[id]` | `GET /api/rnd/detail?id=` | mọi user | `USE_NEST_RND_DETAIL=1` |

```bash
# từ ncptsp, Nest đang chạy :3001
pnpm run phase7:parity
```

Hoặc `?check=2` trên từng trang. Prod bật **từng** flag khi script `ok`.

**DoD Phase 7:** GET BFF qlhn + rnd submodules + flag mặc định tắt + parity. GET không ghi. Nghiệp vụ Sapo / QLHN / R&D giữ nguyên.

## Page BFF + mutations (Phase 8)

GET còn lại + mọi server action (trừ cookie login) chạy trên Nest. Flag mặc định **tắt**. `USE_NEST_ALL=1` trên Next = cắt service-role: Next không còn `supabaseAdmin()`.

| Bề mặt | Nest | Flag |
|---|---|---|
| `getCurrentUser` / login gate | `GET /api/me`, `GET /api/me/gate` | `USE_NEST_ME=1` |
| Dash layout | `GET /api/shell` | `USE_NEST_SHELL=1` |
| `/posts` | `GET /api/posts` | `USE_NEST_POSTS=1` |
| `/users` | `GET /api/users` | `USE_NEST_USERS=1` |
| `/account` | `GET /api/account` | `USE_NEST_ACCOUNT=1` |
| `/rnd` tabs | `GET /api/rnd/tabs` | `USE_NEST_RND_TABS=1` |
| Lấy source | `GET /api/rnd/source?product=` (ghi log) | `USE_NEST_RND_SOURCE=1` |
| TestResults DB | `GET /api/rnd/test-results` | (theo `USE_NEST_RND_DASHBOARD`) |
| MetaAdmin | `GET /api/team/meta-admin` | (theo `USE_NEST_TEAM`) |
| `/register` teams + tạo user | `GET /api/register/teams`, `POST /api/register` | `USE_NEST_REGISTER=1` |
| Server actions | `POST /api/mut/:module/:op` | `USE_NEST_MUT=1` hoặc `USE_NEST_MUT_<MODULE>=1` |
| TikTok DB write | `POST /api/tiktok/save` | `USE_NEST_TIKTOK=1` |
| Setup pages | `POST /api/setup` (CRON_SECRET) | `USE_NEST_SETUP=1` |

**Giữ trên Next:** cookie login/logout, `changeOwnPassword`, `signOutEverywhere`, `POST /api/internal/revalidate`, TikTok OAuth redirect (ghi DB trên Nest).

```bash
# từ ncptsp, Nest :3001
pnpm run phase8:parity
```

**Cutover prod:** bật `USE_NEST_ALL=1` trên Vercel Next → xoá `SUPABASE_SECRET_KEY` và `ORDERS_SUPABASE_SECRET_KEY` khỏi env Next. Nest vẫn giữ secret. Rollback: tắt `USE_NEST_ALL`, gắn lại secret.

**DoD Phase 8:** Nest có GET còn lại + POST mut; Next khi flag on không gọi `sb.*` / `supabaseAdmin()`; `GET /api/rnd/source` ghi trên Nest; prod có thể xoá service-role khỏi Next sau `USE_NEST_ALL=1`.

## Next thin (Phase 9)

Next là **cookie shell**: RSC `nestOrLocal` / action `viaNest` / grid `/api/rnd/workspace`. `USE_NEST_ALL=1` → không chạy `local*Page` hay `sb.*` trên request (kể cả `?check=2`). Giữ `src/lib` cho rollback + bundle `@ncptsp/core`.

**Giữ trên Next:** cookie login/logout/`proxy.ts`, `changeOwnPassword`, `signOutEverywhere`, `POST /api/internal/revalidate`, TikTok OAuth redirect (ghi Nest). Không SPA / Vite.

```bash
# Next .env.local
NEST_API_URL=http://localhost:3001
USE_NEST_ALL=1
```

`?check=2` khi ALL → `{ ok: true, via: "nest-all" }` (không so local). Parity script Phase 6–8 vẫn dùng khi **tắt** ALL.

**DoD Phase 9:** `USE_NEST_ALL=1` thì request Next không fallback DB; URL trang không đổi; cron Phase 1–3.5 không đổi. Rollback: tắt `USE_NEST_ALL`. SPA `/tasks` không thuộc phase này.

## Dọn + vận hành (Phase 10)

Không xóa `src/lib` / `unstable_cache` (rollback + bundle). Thin: `nestGet` `cache: "no-store"`. Checklist: `ncptsp/docs/CUTOVER.md`. ADR: `ncptsp/docs/ADR-NEST-THIN.md`.

- `GET /api/health` — liveness (không DB)
- `GET /api/health/ready` — ping `core.sync_runs` (503 nếu DB/env lỗi)
- Log HTTP `METHOD url status ms` (bỏ `/api/health*`); log cron; 5xx kèm path

```bash
curl http://localhost:3001/api/health
curl http://localhost:3001/api/health/ready
```

**DoD Phase 10:** một cron runner (GitHub → Nest); một REST surface (`USE_NEST_ALL`); Next không còn service-role; giám sát 2 tuần theo CUTOVER. Nâng gói Supabase nếu CPU kẹt — Nest không làm query nhanh hơn.

## Worker cron (Phase 1–3.5)

- `GET /api/health` — health check
- `GET /api/cron/sync` — mirror Next `src/app/api/cron/sync`
- `GET /api/cron/spu-summary` — mirror Next `src/app/api/cron/spu-summary` (`wait`, `ifchanged`, `check=1/2/3`, `video=inc|full`, `lines=refresh`)
- `GET /api/cron/videos` — mirror Next `src/app/api/cron/videos` (`wait=1`)

Tất cả cron: Bearer `CRON_SECRET`. Logic: `@ncptsp/core` = `packages/core` (vendor `dist/*.cjs` từ `ncptsp/packages/ncptsp-core`).

Sau job, `bust`/`bustSoft` trong lib POST `APP_URL/api/internal/revalidate` (Next xoá cache). **GitHub Actions prod** gọi `WORKER_URL` (Nest). Next `/api/cron/*` trả 410 khi `CRON_ON_WORKER=1`.

## Chạy local

```bash
# 1. Bundle (có sibling Next → rebuild + copy; không thì dùng dist đã commit)
pnpm run build:core
# hoặc từ ncptsp: pnpm run sync:core

# 2. Env
cp .env.example .env
# điền biến (copy từ ncptsp/.env.local) + APP_URL=http://localhost:3000

# 3. API
cd /path/to/BE_T6
pnpm install
pnpm run start:dev
```

Thử:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  "http://localhost:3001/api/cron/sync?days=1&postDays=3&wait=1"

curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3001/api/cron/videos
curl -H "Authorization: Bearer $CRON_SECRET" \
  "http://localhost:3001/api/cron/spu-summary?ifchanged=1"
```

Sau khi sửa `ncptsp/src/lib` hoặc shim: `cd ncptsp && pnpm run sync:core` rồi commit `BE_T6/packages/core/dist/*.cjs`.

## Cutover prod

Checklist đủ: `../NCPTSP/ncptsp/docs/CUTOVER.md` (nếu clone cạnh nhau).

1. Deploy Nest: `APP_URL` = Next, `WORKER_PUBLIC_URL` = Nest public, `CRON_SECRET` giống Vercel.
2. Deploy Next: `NEST_API_URL` + `USE_NEST_ALL=1` + `CRON_ON_WORKER=1` (webhook `/api/internal/revalidate` giữ).
3. GitHub secret `WORKER_URL` = Nest (không `/` cuối).
4. `workflow_dispatch` sync một lần — 202, sidebar Next cập nhật. `GET` Next `/api/cron/sync` → 410.
5. Xóa `SUPABASE_SECRET_KEY` / `ORDERS_SUPABASE_SECRET_KEY` trên Vercel Next. Nest giữ secret.

`vercel.json` không có `crons` — đừng thêm lại.

## Rollback

1. Vercel: xóa `CRON_ON_WORKER` (hoặc `=0`).
2. GitHub: `WORKER_URL` = `https://ncptsp.vercel.app` (hoặc revert 3 workflow về `APP_URL`).
3. Chạy tay workflow `sync` — 202 từ Next.
4. Dừng Nest cron nếu còn bị gọi tay (tránh double sync).

Cache không bust: `POST $APP_URL/api/internal/revalidate` với Bearer `CRON_SECRET` và `{"tags":["sync","spu-data"],"profile":"max"}`.

Không bật lại Vercel `crons` khi GitHub vẫn chạy.

## Port

Mặc định **3001** (Next dev thường 3000).

## Test

```bash
pnpm test
pnpm test:e2e
```
