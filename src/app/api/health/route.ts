import { NextResponse } from "next/server";
import { getDatabaseDiagnostics, prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const diag = getDatabaseDiagnostics();

  if (!diag.dbConfigured) {
    return NextResponse.json(
      {
        ok: false,
        ...diag,
        tablesReady: false,
        errorCode: "MISSING_DATABASE_URL",
        hint: "Set DATABASE_URL to a PostgreSQL connection string in Vercel Environment Variables and redeploy.",
      },
      { status: 500 }
    );
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    await prisma.settings.findFirst({ select: { id: true } });
    return NextResponse.json({
      ok: true,
      ...diag,
      tablesReady: true,
    });
  } catch (err: unknown) {
    const prismaErr = err as { code?: string; name?: string };
    const code = prismaErr?.code || prismaErr?.name || "DB_ERROR";
    const tablesMissing = code === "P2021";

    return NextResponse.json(
      {
        ok: false,
        ...diag,
        tablesReady: false,
        errorCode: code,
        hint: tablesMissing
          ? "Connected to PostgreSQL, but tables are missing. Run `prisma db push --schema=prisma/schema.postgres.prisma` and `tsx prisma/seed.ts` (or trigger a fresh Vercel deploy)."
          : "Database query failed during health check. Verify DATABASE_URL, SSL mode, and Prisma runtime.",
      },
      { status: 500 }
    );
  }
}
