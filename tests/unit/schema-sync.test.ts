import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("Prisma schema dual-provider parity", () => {
  it("keeps prisma/schema.postgres.prisma identical to schema.prisma except datasource provider", () => {
    const root = process.cwd();
    const sqliteSchema = fs.readFileSync(path.join(root, "prisma", "schema.prisma"), "utf8");
    const postgresSchema = fs.readFileSync(
      path.join(root, "prisma", "schema.postgres.prisma"),
      "utf8"
    );

    expect(sqliteSchema).toContain('provider = "sqlite"');
    expect(postgresSchema).toContain('provider = "postgresql"');
    expect(sqliteSchema.replace('provider = "sqlite"', 'provider = "postgresql"')).toBe(
      postgresSchema
    );
  });
});

