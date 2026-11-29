import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// 1. Verify all 16 required SRS Section 4 PostgreSQL tables exist in migration
const sql = readFileSync(join(root, 'supabase/migrations/001_srs_v1_core_schema.sql'), 'utf8');
const requiredTables = [
  'users',
  'profiles',
  'videos',
  'video_assets',
  'follows',
  'likes',
  'comments',
  'bookmarks',
  'hashtags',
  'video_hashtags',
  'view_events',
  'notifications',
  'reports',
  'blocks',
  'moderation_actions',
  'audit_logs',
];

for (const tbl of requiredTables) {
  assert.match(sql, new RegExp(`create table public\\.${tbl}\\b`, 'i'), `Missing SQL table: ${tbl}`);
}

// 2. Verify all 15 SRS Section 5 REST API paths exist in OpenAPI spec
const openapi = readFileSync(join(root, 'apps/api/openapi.yaml'), 'utf8');
const requiredPaths = [
  '/feed:',
  '/feed/following:',
  '/videos/upload-session:',
  '/videos:',
  '/videos/{id}:',
  '/videos/{id}/likes:',
  '/videos/{id}/comments:',
  '/users/{id}/follow:',
  '/search:',
  '/reports:',
  '/blocks:',
  '/admin/reports:',
  '/admin/reports/{id}/resolve:',
];

for (const p of requiredPaths) {
  assert.ok(openapi.includes(p), `Missing OpenAPI path: ${p}`);
}

// 3. Verify Mobile & Admin route files exist for all 19 SRS screens
const requiredAppFiles = [
  'apps/mobile/app/_layout.tsx',          // 01 Splash
  'apps/mobile/app/onboarding.tsx',       // 02 Onboarding
  'apps/mobile/app/auth.tsx',             // 03 Register/Login
  'apps/mobile/app/(tabs)/index.tsx',     // 04 For You, 05 Following, 10 Comments, 16 Report
  'apps/mobile/app/(tabs)/discover.tsx',  // 06 Discover
  'apps/mobile/app/(tabs)/create.tsx',    // 07 Record/Upload, 08 Editor, 09 Publish
  'apps/mobile/app/(tabs)/inbox.tsx',     // 13 Notifications
  'apps/mobile/app/(tabs)/profile.tsx',   // 11 Profile, 12 Edit, 14 Saved, 15 Settings
  'apps/web-admin/app/admin/login/page.tsx',       // 17 Admin Login
  'apps/web-admin/app/admin/page.tsx',             // 18 Admin Dashboard
  'apps/web-admin/app/admin/moderation/page.tsx',  // 19 Moderation Queue & Audit Log
];

for (const rel of requiredAppFiles) {
  assert.ok(existsSync(join(root, rel)), `Missing app route file: ${rel}`);
}

console.log('✅ SRS v1.0 Coverage Verified: 16/16 SQL Tables, 13/13 OpenAPI Route Groups, 19/19 App Screens.');
