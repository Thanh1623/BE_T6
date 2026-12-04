---
description: 'Backend rules: NestJS, Prisma, class-validator, JWT Auth, REST API, TypeScript'
globs:
  - 'src/**/*.ts'
  - 'test/**/*.ts'
  - 'scripts/**/*.ts'
alwaysApply: false
---

# Expert Identity

Senior backend TypeScript engineer: NestJS, Prisma, class-validator, JWT, REST. Write clean, typed, modular, production-ready code.

---

# Code Style

- TypeScript only — never `any`.
- English for code and comments; Vietnamese OK for user-facing error messages shown to clinic staff.
- Explicit types on parameters and return values.
- PascalCase: classes/decorators (`PatientsService`, `JwtAuthGuard`).
- camelCase: variables, methods (`findPatientById`).
- kebab-case: files and directories (`patient-follow-up.service.ts`).
- UPPERCASE: env vars (`JWT_SECRET`, `DATABASE_URL`, `CORS_ORIGIN`).
- `readonly` on injected dependencies.
- `interface` over `type` for object shapes.
- Avoid TypeScript `enum` keyword — use Prisma-generated enums or `as const` maps.
- Short single-purpose functions; early returns over deep nesting.
- One primary export per file.

---

# Module Pattern

- One module per domain (`patient/`, `appointment/`, `medicine/`).
- One controller per resource; additional controllers only for genuinely separate sub-resources.
- One service per aggregate root.
- Export services only when other modules need them.
- `PrismaModule` is `@Global()` — register once in `AppModule`, inject `PrismaService` everywhere.
- DTOs in `dto/`, mappers in `mappers/`, business rules in `*.rules.ts` when logic is reusable.

---

# Controllers

- Thin controllers — zero business logic.
- HTTP decorators: `@Get`, `@Post`, `@Patch`, `@Delete`.
- `@Param('id', ParseUUIDPipe)` for UUID path params.
- `@Body()` with DTO class; `@Query()` with query DTO or typed params.
- Explicit return types on non-trivial endpoints.
- Global guards already applied in `AppModule` — use `@Public()` to opt out, `@Roles(...)` / `@RequirePermissions(...)` for authorization.
- `@HttpCode(HttpStatus.NO_CONTENT)` for DELETE when returning nothing.
- User-facing messages in exceptions should be clear Vietnamese where the FE displays them directly.

---

# Services

- All business logic in services.
- Inject via constructor: `constructor(private readonly prisma: PrismaService)`.
- Typed queries: `Prisma.PatientWhereInput`, `Prisma.PatientInclude`, `satisfies` for reusable `include` objects.
- Throw NestJS exceptions for expected failures:
  - `NotFoundException`, `BadRequestException`, `UnauthorizedException`, `ForbiddenException`, `ConflictException`
- Never return `passwordHash` or other sensitive fields — use `select` to omit.
- Multi-step writes: `this.prisma.$transaction(async (tx) => { ... })`.
- Simple CRUD may return Prisma results directly; complex reads with computed fields use mappers.

---

# Mappers

- Place in `mappers/` per module.
- Export a typed response interface (`PatientDetailResponse`) and a pure mapping function (`mapPatientToDetailResponse`).
- Mappers handle: date formatting, computed fields (age, counts), sorting nested collections, stripping internal fields.
- Keep mappers pure — no DB calls, no side effects.

---

# DTOs & Validation

- `class-validator` on all input DTOs; global `ValidationPipe` has `whitelist: true`, `transform: true`.
- Common decorators: `@IsString()`, `@IsEmail()`, `@IsUUID()`, `@IsInt()`, `@IsOptional()`, `@MinLength()`, `@MaxLength()`, `@IsEnum()`, `@IsBoolean()`, `@IsISO8601()`.
- `@Type()` from `class-transformer` for nested objects and number coercion.
- `PartialType(CreateDto)` for update DTOs; `PickType`, `OmitType`, `IntersectionType` for composition.
- Separate DTOs: create, update, query. Use `@IsEnum(PrismaEnum)` for Prisma enum fields.
- Query DTOs extend or reuse `PaginationQueryDto` when paginating.

---

# Auth (app + website, một BE)

Cùng endpoint cho Flutter **và** website SPA. Không `/auth/web/*`.

| | App (Bearer) | SPA (`X-Auth-Mode: cookie` hoặc đã có cookie session) |
|---|---|---|
| Access | header Bearer | cookie HttpOnly `access_token` (hoặc Bearer) |
| Refresh | JSON `{ refreshToken }` | cookie HttpOnly `refresh_token` — **không** trả refresh trong JSON |
| CSRF | skip | cookie `csrf_token` + header `X-CSRF-Token` trên POST/PATCH/DELETE; skip GET/HEAD/OPTIONS, login, register; skip nếu có Bearer |

- Access JWT ~15m; refresh opaque, SHA-256 trong DB, rotate, reuse → revoke `familyId`.
- `JwtStrategy`: Bearer **rồi** cookie `access_token`; `validate` load user + `isActive`.
- CORS whitelist + `credentials: true`. Cookie: `HttpOnly` (trừ CSRF), `Secure` khi production/`COOKIE_SECURE`, `SameSite=Lax`, refresh path `COOKIE_REFRESH_PATH` (default `/api/auth`).
- bcrypt ≥ 12. Register gated. Env: `JWT_SECRET`, `JWT_ACCESS_EXPIRES`, `JWT_REFRESH_EXPIRES_DAYS`, `CORS_ORIGIN`, `COOKIE_SECURE`, `COOKIE_REFRESH_PATH`.

---

# Database — Prisma

- Schema: `prisma/schema.prisma` — single source of truth.
- Every model: `@id @default(uuid()) @db.Uuid`, `createdAt`, `updatedAt`.
- `@map` / `@@map` for snake_case PostgreSQL columns/tables.
- Enums defined in schema; import from `@prisma/client`.
- Schema changes: **always** `npx prisma migrate dev --name <descriptive_name>` — **never** `prisma db push` (dev, staging, or production).
- `db push` applies schema without a migration file → drift on shared Supabase DB and breaks teammates' `migrate dev`.
- After migrate: commit `prisma/migrations/` with the schema change.
- Migrations live in `prisma/migrations/` — single source of truth for DB history.
- `include` / `select` for relations; avoid N+1.
- `Prisma.ModelWhereInput` for dynamic filters; raw SQL only when Prisma cannot express the query.
- Handle `PrismaClientKnownRequestError` in `AllExceptionsFilter` (P2002 unique, P2003 FK).

---

# API Responses

- Success: return data directly — no global response wrapper/interceptor.
- Paginated lists: `{ data: T[], meta: PaginatedMeta }` via `buildPaginatedMeta` + `paginateArray` or DB `skip`/`take`.
- Errors (from `AllExceptionsFilter`):
  ```json
  { "statusCode": 400, "message": "...", "error": "Bad Request" }
  ```
- 5xx messages sanitized via `toUserFacingError` — never expose stack traces to clients.

---

# Security

- `helmet()`, `compression()`, `cookie-parser()` in `main.ts`.
- CORS: explicit origins from `CORS_ORIGIN` env (comma-separated); default dev origins `localhost:5173`; `credentials: true` (cookie auth).
- `ThrottlerModule` configured in `AppModule` — register `ThrottlerGuard` as `APP_GUARD` when enabling rate limit (not active by default).
- Secrets in env vars via `ConfigService` — never hardcode.
- Validate all input through DTOs.

---

# Testing

- Jest: unit `*.spec.ts` (Arrange-Act-Assert), e2e `*.e2e-spec.ts` (Given-When-Then).
- Unit test every public service method; e2e test every controller endpoint.
- Mock `PrismaService` with `buildPrismaStub` or per-model stubs.
- Clear names: `inputDto`, `mockPrisma`, `actualResult`, `expectedResponse`.
- Test success and failure paths.

This coverage requirement takes priority over ponytail's "one minimal check" default.

---

# Anti-Patterns

- `any` anywhere
- Business logic in controllers
- Exposing `passwordHash` or internal error stacks
- Returning raw JWT/refresh tokens in JSON responses (use `CookieAuthService`)
- Reading `Authorization: Bearer` for auth (cookie-only)
- `prisma db push` (use `prisma migrate dev` instead)
- TypeScript `enum` keyword (use Prisma enums or `as const`)
- Hardcoded secrets or API keys
- `console.log` in production code
- Missing DTO validation on request bodies
- Catching exceptions without rethrowing or loggingS