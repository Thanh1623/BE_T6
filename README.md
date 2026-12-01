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
- `GET /api/health` và `/api/cron/*` không cần user JWT (cron vẫn `Bearer CRON_SECRET`)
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

1. Deploy Next (webhook `/api/internal/revalidate`; `CRON_ON_WORKER` chưa bật).
2. Deploy Nest: `APP_URL` = Next, `WORKER_PUBLIC_URL` = Nest public, `CRON_SECRET` giống Vercel.
3. GitHub secret `WORKER_URL` = Nest (không `/` cuối). Merge workflow.
4. `workflow_dispatch` sync một lần — 202, sidebar Next cập nhật.
5. Vercel: `CRON_ON_WORKER=1`. `GET` Next `/api/cron/sync` → 410.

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
