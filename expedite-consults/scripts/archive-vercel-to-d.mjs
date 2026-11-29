#!/usr/bin/env node
/**
 * Archive all live Vercel projects, source files, env vars, domains,
 * integrations, and billing metadata onto D:\Vercel-Archive.
 *
 * Authentication: uses VERCEL_TOKEN env var or the authenticated Vercel CLI
 * session token from %APPDATA%\com.vercel.cli\Data\auth.json (never logged).
 */

import fs from "fs";
import path from "path";
import os from "os";

const TEAM_ID = "team_PmBgHpvwG47YcwO7HgUUQqMV";
const ARCHIVE_ROOT = "D:\\Vercel-Archive";
const META_DIR = path.join(ARCHIVE_ROOT, "_meta");
const CLI_DIR = path.join(ARCHIVE_ROOT, "cli-projects");
const GIT_DIR = path.join(ARCHIVE_ROOT, "git-projects");
const CONCURRENCY = 10;

function loadToken() {
  if (process.env.VERCEL_TOKEN) return process.env.VERCEL_TOKEN.trim();
  const candidates = [
    path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "com.vercel.cli", "Data", "auth.json"),
    path.join(os.homedir(), ".local", "share", "com.vercel.cli", "auth.json"),
    path.join(os.homedir(), "Library", "Application Support", "com.vercel.cli", "auth.json"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const parsed = JSON.parse(fs.readFileSync(p, "utf8"));
      if (parsed.token) return parsed.token;
    }
  }
  throw new Error("Could not find Vercel CLI auth token. Run `vercel login` first.");
}

const TOKEN = loadToken();

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function vercelFetch(apiPath, { retries = 5, rawBuffer = false } = {}) {
  const sep = apiPath.includes("?") ? "&" : "?";
  const url = `https://api.vercel.com${apiPath}${apiPath.includes("teamId=") ? "" : `${sep}teamId=${TEAM_ID}`}`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${TOKEN}` },
      });
      if (res.status === 429) {
        const retryAfter = Number(res.headers.get("retry-after") || "2");
        await sleep(Math.max(retryAfter * 1000, 1500 * (attempt + 1)));
        continue;
      }
      if (res.status >= 500 && attempt < retries) {
        await sleep(1000 * (attempt + 1));
        continue;
      }
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        const err = new Error(`HTTP ${res.status} on ${apiPath}: ${text.slice(0, 200)}`);
        err.status = res.status;
        throw err;
      }
      if (rawBuffer) {
        return Buffer.from(await res.arrayBuffer());
      }
      return await res.json();
    } catch (err) {
      if (attempt === retries || (err.status && err.status >= 400 && err.status < 500 && err.status !== 429)) {
        throw err;
      }
      await sleep(1000 * (attempt + 1));
    }
  }
}

async function fetchAllProjects() {
  const all = [];
  let next = null;
  while (true) {
    const qs = next ? `/v9/projects?limit=100&until=${next}` : `/v9/projects?limit=100`;
    const data = await vercelFetch(qs);
    const items = Array.isArray(data) ? data : data.projects || [];
    all.push(...items);
    if (!data.pagination || !data.pagination.next) break;
    next = data.pagination.next;
  }
  const byId = new Map();
  for (const p of all) byId.set(p.id, p);
  return [...byId.values()];
}

function sanitizeFilename(name) {
  return name.replace(/[<>:"|?*]/g, "_");
}

function collectSrcFiles(nodes, prefix = "") {
  const files = [];
  for (const node of nodes || []) {
    if (node.type === "directory") {
      if (node.name === "node_modules" || node.name === ".next" || node.name === ".git") {
        continue;
      }
      const nextPrefix = prefix ? `${prefix}/${node.name}` : node.name;
      files.push(...collectSrcFiles(node.children, nextPrefix));
    } else if (node.type === "file" && node.uid) {
      const rel = prefix ? `${prefix}/${node.name}` : node.name;
      files.push({ rel, uid: node.uid });
    }
  }
  return files;
}

async function runPool(items, concurrency, fn) {
  let idx = 0;
  const results = new Array(items.length);
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

function formatEnvValue(val) {
  if (val === undefined || val === null) return "";
  const s = String(val);
  if (/[\r\n"'`# ]/.test(s) || s === "") {
    return JSON.stringify(s);
  }
  return s;
}

async function exportProjectEnvs(project, projectDir) {
  const envs = project.env || [];
  if (envs.length === 0) return { total: 0, decrypted: 0, sensitive: 0, failed: 0 };

  const lines = [
    `# Exported from Vercel project: ${project.name} (${project.id})`,
    `# Exported at: ${new Date().toISOString()}`,
    "",
  ];
  const sensitiveKeys = [];
  let decrypted = 0;
  let failed = 0;

  for (const e of envs) {
    if (e.type === "sensitive") {
      sensitiveKeys.push(`${e.key} (targets: ${(e.target || []).join(",")})`);
      continue;
    }
    try {
      const detail = await vercelFetch(`/v1/projects/${project.id}/env/${e.id}`);
      const val = detail.value;
      const targets = (e.target || []).join(",");
      lines.push(`# target=${targets}`);
      lines.push(`${e.key}=${formatEnvValue(val)}`);
      decrypted++;
    } catch (err) {
      failed++;
      lines.push(`# FAILED TO DECRYPT ${e.key}: ${err.message}`);
    }
  }

  if (decrypted > 0 || failed > 0) {
    fs.writeFileSync(path.join(projectDir, ".env.production"), lines.join("\n") + "\n", "utf8");
  }
  if (sensitiveKeys.length > 0) {
    fs.writeFileSync(
      path.join(projectDir, ".env.sensitive-keys.txt"),
      `# These environment variable keys were marked "sensitive" in Vercel and cannot be read back via API.\n# Rotate or re-enter their values manually when running locally.\n\n` +
        sensitiveKeys.join("\n") +
        "\n",
      "utf8"
    );
  }
  return { total: envs.length, decrypted, sensitive: sensitiveKeys.length, failed };
}

function pickProductionDeployment(project) {
  const prod = project.targets && project.targets.production;
  if (prod && prod.id) return prod;
  for (const d of project.latestDeployments || []) {
    if (d.readyState === "READY") return d;
  }
  return (project.latestDeployments || [])[0] || null;
}

async function main() {
  fs.mkdirSync(META_DIR, { recursive: true });
  fs.mkdirSync(CLI_DIR, { recursive: true });
  fs.mkdirSync(GIT_DIR, { recursive: true });

  console.log("1) Fetching team billing, domains, integrations, and full project list...");
  const [team, domains, integrations, projects] = await Promise.all([
    vercelFetch(`/v2/teams/${TEAM_ID}`),
    vercelFetch(`/v5/domains?limit=100`).catch((e) => ({ error: e.message })),
    vercelFetch(`/v1/integrations/configurations?view=account`).catch((e) => ({ error: e.message })),
    fetchAllProjects(),
  ]);

  fs.writeFileSync(path.join(META_DIR, "team-billing.json"), JSON.stringify(team, null, 2), "utf8");
  fs.writeFileSync(path.join(META_DIR, "domains.json"), JSON.stringify(domains, null, 2), "utf8");
  fs.writeFileSync(path.join(META_DIR, "integrations.json"), JSON.stringify(integrations, null, 2), "utf8");
  fs.writeFileSync(path.join(META_DIR, "projects-full.json"), JSON.stringify(projects, null, 2), "utf8");

  console.log(`   Found ${projects.length} projects, ${(domains.domains || []).length} domains, ${Array.isArray(integrations) ? integrations.length : 0} integrations.`);

  // Content-addressed cache of downloaded file bytes by Vercel file UID (SHA-1)
  const blobCacheDir = path.join(ARCHIVE_ROOT, "_meta", "_blob-cache");
  fs.mkdirSync(blobCacheDir, { recursive: true });

  const manifest = [];
  const archivedGitKeys = new Map(); // repo+root+sha -> first projectName

  let idx = 0;
  for (const project of projects) {
    idx++;
    const isGit = Boolean(project.link);
    const safeName = sanitizeFilename(project.name);
    const baseDir = isGit ? GIT_DIR : CLI_DIR;
    const projectDir = path.join(baseDir, safeName);
    fs.mkdirSync(projectDir, { recursive: true });

    const prod = pickProductionDeployment(project);
    const dplId = prod ? prod.id : null;
    const aliases = prod && prod.alias ? prod.alias : [];
    const customDomains = aliases.filter((a) => !a.endsWith(".vercel.app"));
    const gitMeta = prod && prod.meta ? prod.meta : {};

    // Save clean project metadata
    const metaObj = {
      id: project.id,
      name: project.name,
      framework: project.framework || null,
      nodeVersion: project.nodeVersion || null,
      rootDirectory: project.rootDirectory || null,
      buildCommand: project.buildCommand || null,
      installCommand: project.installCommand || null,
      outputDirectory: project.outputDirectory || null,
      createdAt: project.createdAt ? new Date(project.createdAt).toISOString() : null,
      updatedAt: project.updatedAt ? new Date(project.updatedAt).toISOString() : null,
      sourceType: isGit ? "git" : "cli",
      gitLink: project.link || null,
      productionDeploymentId: dplId,
      productionDeploymentUrl: prod ? `https://${prod.url}` : null,
      productionCreatedAt: prod && prod.createdAt ? new Date(prod.createdAt).toISOString() : null,
      productionGitCommitSha: gitMeta.gitCommitSha || null,
      productionGitCommitRef: gitMeta.gitCommitRef || null,
      productionGitCommitMessage: gitMeta.gitCommitMessage || null,
      aliases,
      customDomains,
      envKeys: (project.env || []).map((e) => ({
        key: e.key,
        type: e.type,
        target: e.target,
      })),
    };
    fs.writeFileSync(path.join(projectDir, "_vercel-project.json"), JSON.stringify(metaObj, null, 2), "utf8");

    // Export env vars
    const envStats = await exportProjectEnvs(project, projectDir);

    // Check if duplicate Git deployment with identical repo+root+sha
    const gitDedupKey = isGit
      ? `${project.link.org}/${project.link.repo}|${project.rootDirectory || "."}|${gitMeta.gitCommitSha || "none"}`
      : null;

    let fileStats = { totalFiles: 0, downloaded: 0, cached: 0, failed: 0, skippedReason: null };

    if (!dplId) {
      fileStats.skippedReason = "no_deployment";
    } else if (gitDedupKey && archivedGitKeys.has(gitDedupKey)) {
      fileStats.skippedReason = `duplicate_of_${archivedGitKeys.get(gitDedupKey)}`;
    } else {
      if (gitDedupKey) archivedGitKeys.set(gitDedupKey, project.name);
      try {
        const tree = await vercelFetch(`/v6/deployments/${dplId}/files`);
        const srcNode = Array.isArray(tree) ? tree.find((n) => n.name === "src" && n.type === "directory") : null;
        if (!srcNode) {
          fileStats.skippedReason = "no_src_tree_on_vercel";
        } else {
          const files = collectSrcFiles(srcNode.children);
          fileStats.totalFiles = files.length;
          const srcRoot = path.join(projectDir, "src");
          fs.mkdirSync(srcRoot, { recursive: true });

          await runPool(files, CONCURRENCY, async (f) => {
            try {
              const safeParts = f.rel.split("/").map((seg) => seg.replace(/[<>:"|?*]/g, "_"));
              const destPath = path.join(srcRoot, ...safeParts);
              if (fs.existsSync(destPath)) {
                fileStats.cached++;
                return;
              }
              fs.mkdirSync(path.dirname(destPath), { recursive: true });
              const cachePath = path.join(blobCacheDir, f.uid);

              if (fs.existsSync(cachePath)) {
                fs.copyFileSync(cachePath, destPath);
                fileStats.cached++;
                return;
              }
              const resp = await vercelFetch(`/v7/deployments/${dplId}/files/${f.uid}`);
              if (resp && typeof resp.data === "string") {
                const buf = Buffer.from(resp.data, "base64");
                fs.writeFileSync(cachePath, buf);
                fs.writeFileSync(destPath, buf);
                fileStats.downloaded++;
              } else {
                fileStats.failed++;
              }
            } catch (e) {
              fileStats.failed++;
            }
          });
        }
      } catch (err) {
        fileStats.skippedReason = `tree_error:${err.message.slice(0, 80)}`;
      }
    }

    const entry = {
      name: project.name,
      id: project.id,
      sourceType: isGit ? "git" : "cli",
      repo: isGit ? `${project.link.org}/${project.link.repo}` : null,
      rootDirectory: project.rootDirectory || ".",
      deploymentId: dplId,
      customDomains,
      envStats,
      fileStats,
      archivePath: projectDir,
    };
    manifest.push(entry);

    const statusStr = fileStats.skippedReason
      ? `skip(${fileStats.skippedReason})`
      : `files:${fileStats.totalFiles} (dl:${fileStats.downloaded}, cache:${fileStats.cached}, fail:${fileStats.failed})`;
    console.log(
      `[${String(idx).padStart(3)}/${projects.length}] ${project.name.padEnd(36)} | ${(isGit ? "git" : "cli").padEnd(3)} | env:${envStats.decrypted}/${envStats.total}(sens:${envStats.sensitive}) | ${statusStr}`
    );
  }

  // Clean up blob cache after copying into every project folder
  fs.rmSync(blobCacheDir, { recursive: true, force: true });

  fs.writeFileSync(path.join(META_DIR, "archive-manifest.json"), JSON.stringify(manifest, null, 2), "utf8");

  // Summary metrics
  const cliSaved = manifest.filter((m) => m.sourceType === "cli" && m.fileStats.totalFiles > 0);
  const gitWithSrc = manifest.filter((m) => m.sourceType === "git" && m.fileStats.totalFiles > 0);
  const gitNoSrc = manifest.filter((m) => m.sourceType === "git" && m.fileStats.skippedReason === "no_src_tree_on_vercel");
  const totalFilesSaved = manifest.reduce((s, m) => s + m.fileStats.downloaded + m.fileStats.cached, 0);
  const totalFailedFiles = manifest.reduce((s, m) => s + m.fileStats.failed, 0);
  const totalEnvsDecrypted = manifest.reduce((s, m) => s + m.envStats.decrypted, 0);
  const totalEnvsSensitive = manifest.reduce((s, m) => s + m.envStats.sensitive, 0);

  console.log("\n=== ARCHIVE COMPLETE ===");
  console.log(`Archive Root:          ${ARCHIVE_ROOT}`);
  console.log(`Total Projects:        ${manifest.length}`);
  console.log(`CLI projects w/ src:   ${cliSaved.length}`);
  console.log(`Git projects w/ src:   ${gitWithSrc.length}`);
  console.log(`Git projects (no src): ${gitNoSrc.length}`);
  console.log(`Total files written:   ${totalFilesSaved} (failed: ${totalFailedFiles})`);
  console.log(`Env vars decrypted:    ${totalEnvsDecrypted} (sensitive/unreadable: ${totalEnvsSensitive})`);
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
