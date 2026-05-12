# healthvault-api

NestJS backend for HealthVault. Sprint 1 (Onboarding) + Sprint 2 (Upload).

## Quick start

```bash
npm install
npm run start:dev
# API: http://localhost:3000/api
# Ping: http://localhost:3000/api/health
```

## Env vars (`.env` — already configured for dev)

| Variable | Default | Notes |
|---|---|---|
| `JWT_SECRET` | `dev-secret-...` | **Change before any deploy** |
| `USE_STUB_OTP` | `true` | Fixed OTP = `123456`, no MSG91 call |
| `USE_STUB_S3` | `true` | Fake presigned URL, no real S3 |
| `MSG91_AUTH_KEY` | `STUB_KEY` | Fill when `USE_STUB_OTP=false` |
| `AWS_ACCESS_KEY_ID` | `STUB_KEY` | Fill when `USE_STUB_S3=false` |
| `S3_BUCKET` | `hvault-reports-local` | Fill when `USE_STUB_S3=false` |

## Routes

```
GET  /api/health
POST /api/auth/otp/send          { mobile }
POST /api/auth/otp/verify        { mobile, otp, requestId }
POST /api/auth/token/refresh     { refreshToken }
POST /api/users/profile          { name, dob?, gender? }              🔒
GET  /api/users/members                                               🔒
POST /api/users/members          { name, dob?, gender?, relation? }   🔒
POST /api/reports/upload-url     { memberId, fileName, mimeType }     🔒
POST /api/reports/:id/confirm    { testDate, labName, city, category, notes? } 🔒
GET  /api/reports                ?memberId&category&page&limit        🔒
GET  /api/reports/:id                                                 🔒
DELETE /api/reports/:id                                               🔒
```

## Swap stubs → real services

**MSG91:** Set `USE_STUB_OTP=false`, fill `MSG91_AUTH_KEY` + `MSG91_TEMPLATE_ID`,
uncomment `callMsg91()` in `auth.service.ts`.

**AWS S3:** Set `USE_STUB_S3=false`, fill AWS credentials,
uncomment SDK calls in `s3.service.ts`.

**PostgreSQL:** Replace `src/common/store.ts` with TypeORM entities,
add `TypeOrmModule.forRoot()` to `app.module.ts`.

## Structure

```
src/
  common/store.ts          In-memory DB (dev only)
  auth/                    OTP + JWT
  users/                   Profile + family members
  reports/                 Upload flow + CRUD
```
