# VibeLoop Platform — Sprint 1 Monorepo (SRS v1.0)

Standalone short-form vertical video social network built for iOS, Android, and Web within the **\$24,500 / 16–20 week** MVP architecture.

## Monorepo Architecture

- **`packages/shared` (`@vibeloop/shared`)** — Centralized brand config (`brand.ts`), audience taxonomy (Entertainment + Education/Skills + Creator Communities), shared TypeScript DTOs (`contracts.ts`), and the **Section 6 100-Point Feed-Ranking Engine** (`ranking.mjs` + unit tests).
- **`supabase/`** — Complete 16-table PostgreSQL migration (`001_srs_v1_core_schema.sql`) with `citext` case-insensitive usernames, atomic engagement triggers, cursor indexes, Row-Level Security (RLS), and seed hashtags (`seed.sql`).
- **`apps/api` (`@vibeloop/api`)** — Modular **NestJS** backend (`/api/v1/*`) + OpenAPI 3.1 contract (`openapi.yaml`), Cloudflare Stream direct upload sessions (`<= 60s`, `<= 150 MB`), HMAC-SHA256 webhook verification, RBAC `StaffGuard`, and immutable `audit_logs`.
- **`apps/mobile` (`@vibeloop/mobile`)** — **React Native + Expo Router** iOS/Android app implementing Screens `01`–`16` with dark-mode 9:16 viewing and Electric Lime (`#A3E635`) accents.
- **`apps/web-admin` (`@vibeloop/web-admin`)** — **Next.js App Router** Web Viewer + Staff Admin Console implementing Screens `17`–`19` (`Admin Login`, `Dashboard`, and `Moderation Queue + Audit History`).

## Verify Sprint 1 Pipeline Locally

```bash
npm test
npm run lint:sql
```
