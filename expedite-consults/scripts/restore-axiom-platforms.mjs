#!/usr/bin/env node
/**
 * Safely restore the 6 upgraded AXIOM v4.2 platforms from D:\Vercel-Archive
 * into D:\Anti-gravity\expedite-consults\platforms, backing up the old local
 * copies first and preserving local dev/start port scripts (-p 90XX).
 */

import fs from "fs";
import path from "path";

const ARCHIVE_CLI = "D:\\Vercel-Archive\\cli-projects";
const BACKUP_ROOT = "D:\\Vercel-Archive\\_pre-restore-local-backups\\2026-11-24";
const LOCAL_PLATFORMS = "D:\\Anti-gravity\\expedite-consults\\platforms";

const TARGETS = [
  "06-sca-platform",
  "07-secrets-platform",
  "08-container-security-platform",
  "09-k8s-security-platform",
  "10-iac-security-platform",
  "13-mobile-security-platform",
];

const SKIP_DIRS = new Set(["node_modules", ".next", ".git", ".vercel"]);

function copyTree(src, dest, { skipDirs = SKIP_DIRS } = {}) {
  let count = 0;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.isDirectory() && skipDirs.has(entry.name)) continue;
    const sp = path.join(src, entry.name);
    const dp = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      count += copyTree(sp, dp, { skipDirs });
    } else if (entry.isFile()) {
      fs.copyFileSync(sp, dp);
      count++;
    }
  }
  return count;
}

function mergePackageJson(archivePkgPath, localPkgPath) {
  const archivePkg = JSON.parse(fs.readFileSync(archivePkgPath, "utf8"));
  if (!fs.existsSync(localPkgPath)) return JSON.stringify(archivePkg, null, 2) + "\n";
  const localPkg = JSON.parse(fs.readFileSync(localPkgPath, "utf8"));

  // Keep archive's dependencies/devDependencies/version, preserve local port scripts (-p 90XX)
  const merged = { ...archivePkg };
  if (localPkg.scripts) {
    merged.scripts = { ...(archivePkg.scripts || {}) };
    if (localPkg.scripts.dev && localPkg.scripts.dev.includes("-p ")) {
      merged.scripts.dev = localPkg.scripts.dev;
    }
    if (localPkg.scripts.start && localPkg.scripts.start.includes("-p ")) {
      merged.scripts.start = localPkg.scripts.start;
    }
  }
  return JSON.stringify(merged, null, 2) + "\n";
}

for (const name of TARGETS) {
  const archiveSrc = path.join(ARCHIVE_CLI, name, "src");
  const localDir = path.join(LOCAL_PLATFORMS, name);
  const backupDir = path.join(BACKUP_ROOT, name);

  if (!fs.existsSync(archiveSrc)) {
    throw new Error(`Missing archive source: ${archiveSrc}`);
  }

  // 1. Back up existing local source (excluding node_modules/.next/.git/.vercel)
  let backedUp = 0;
  if (fs.existsSync(localDir)) {
    backedUp = copyTree(localDir, backupDir);
  }

  // 2. Capture merged package.json before copying
  const archivePkgPath = path.join(archiveSrc, "package.json");
  const localPkgPath = path.join(localDir, "package.json");
  const mergedPkg = fs.existsSync(archivePkgPath) ? mergePackageJson(archivePkgPath, localPkgPath) : null;

  // 3. Copy all archived source files into localDir
  const copied = copyTree(archiveSrc, localDir);

  // 4. Write merged package.json preserving local -p 90XX port
  if (mergedPkg) {
    fs.writeFileSync(localPkgPath, mergedPkg, "utf8");
  }

  // 5. Remove stale .next build cache so next dev/build uses restored AXIOM files cleanly
  const nextCache = path.join(localDir, ".next");
  if (fs.existsSync(nextCache)) {
    fs.rmSync(nextCache, { recursive: true, force: true });
  }

  console.log(`[OK] ${name.padEnd(32)} | backed_up=${backedUp} | restored=${copied} | port_preserved=true`);
}

console.log(`\nPre-restore backups saved at: ${BACKUP_ROOT}`);
