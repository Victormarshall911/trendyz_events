import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const POSTGRES_URL_RE = /^postgres(ql)?:\/\//i;
const PREFIXED_DB_KEY_RE = /^(?:[A-Z0-9_]+_)?(?:POSTGRES_PRISMA_URL|DATABASE_URL|POSTGRES_URL)$/;

export function resolveDatabaseConnection(): {
  url: string | undefined;
  envKeyFound: string | null;
  scheme: "postgresql" | "sqlite" | "other" | "missing";
} {
  const priorityKeys = ["DATABASE_URL", "POSTGRES_PRISMA_URL", "POSTGRES_URL"];
  for (const key of priorityKeys) {
    const val = process.env[key]?.trim();
    if (val) {
      return {
        url: val,
        envKeyFound: key,
        scheme: POSTGRES_URL_RE.test(val)
          ? "postgresql"
          : val.startsWith("file:")
            ? "sqlite"
            : "other",
      };
    }
  }

  for (const [key, rawVal] of Object.entries(process.env)) {
    if (!PREFIXED_DB_KEY_RE.test(key)) continue;
    const val = rawVal?.trim();
    if (val && POSTGRES_URL_RE.test(val)) {
      return {
        url: val,
        envKeyFound: key,
        scheme: "postgresql",
      };
    }
  }

  return {
    url: undefined,
    envKeyFound: null,
    scheme: "missing",
  };
}

const resolved = resolveDatabaseConnection();

export function getDatabaseDiagnostics() {
  return {
    dbConfigured: Boolean(resolved.url),
    envKeyFound: resolved.envKeyFound,
    scheme: resolved.scheme,
    vercelEnv: process.env.VERCEL_ENV ?? null,
  };
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(resolved.url && !process.env.DATABASE_URL
      ? { datasources: { db: { url: resolved.url } } }
      : {}),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

globalForPrisma.prisma = prisma;
