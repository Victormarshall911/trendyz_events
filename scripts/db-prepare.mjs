import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

/**
 * Prepares Prisma client, schema push, and idempotent seed across both
 * local SQLite development and hosted PostgreSQL deployments (Vercel).
 */

function loadDotEnvFallback() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    if (!key || process.env[key] !== undefined) continue;

    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

function getLocalBin(name) {
  const binName = process.platform === "win32" ? `${name}.cmd` : name;
  return path.join(process.cwd(), "node_modules", ".bin", binName);
}

function runBin(binName, args, env) {
  const cmd = getLocalBin(binName);
  const res = spawnSync(cmd, args, { stdio: "inherit", env });
  if (res.error) {
    throw res.error;
  }
  if (typeof res.status === "number" && res.status !== 0) {
    process.exit(res.status);
  }
}

loadDotEnvFallback();

const flags = new Set(process.argv.slice(2));
const shouldGenerate = flags.has("--generate") || flags.size === 0;
const shouldPush = flags.has("--push");
const shouldSeed = flags.has("--seed");

const POSTGRES_URL_RE = /^postgres(ql)?:\/\//i;
const PREFIXED_DB_KEY_RE = /^(?:[A-Z0-9_]+_)?(?:POSTGRES_PRISMA_URL|DATABASE_URL|POSTGRES_URL)$/;

function resolveDbUrl() {
  for (const key of ["DATABASE_URL", "POSTGRES_PRISMA_URL", "POSTGRES_URL"]) {
    const val = process.env[key]?.trim();
    if (val) return val;
  }
  for (const [key, rawVal] of Object.entries(process.env)) {
    if (!PREFIXED_DB_KEY_RE.test(key)) continue;
    const val = rawVal?.trim();
    if (val && POSTGRES_URL_RE.test(val)) return val;
  }
  return "";
}

const resolvedDbUrl = resolveDbUrl();

const isPostgres = POSTGRES_URL_RE.test(resolvedDbUrl);
const isVercel = process.env.VERCEL === "1";

const usePostgresSchema = isPostgres || isVercel;
const schemaPath = usePostgresSchema
  ? "prisma/schema.postgres.prisma"
  : "prisma/schema.prisma";

const childEnv = {
  ...process.env,
  ...(resolvedDbUrl ? { DATABASE_URL: resolvedDbUrl } : {}),
};

console.log(
  `[db-prepare] Target schema: ${schemaPath} (provider=${usePostgresSchema ? "postgresql" : "sqlite"})`
);

if (shouldGenerate) {
  runBin("prisma", ["generate", "--schema", schemaPath], childEnv);
}

if (shouldPush || shouldSeed) {
  if (isVercel && !isPostgres) {
    console.warn(
      "[db-prepare] VERCEL=1 detected without a PostgreSQL DATABASE_URL (or POSTGRES_PRISMA_URL). " +
        "Skipping schema push and seed on build. Attach Vercel Postgres / Neon and set DATABASE_URL, then redeploy."
    );
    process.exit(0);
  }

  if (shouldPush) {
    runBin(
      "prisma",
      ["db", "push", "--schema", schemaPath, "--skip-generate"],
      childEnv
    );
  }

  if (shouldSeed && process.env.SEED_ON_BUILD !== "false") {
    runBin("tsx", ["prisma/seed.ts"], childEnv);
  }
}

