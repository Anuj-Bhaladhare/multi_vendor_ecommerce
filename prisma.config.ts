import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations use the direct (non-pooled) connection; the app uses DATABASE_URL via src/lib/db.ts.
const migrationUrl = process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"];

// Local shadow database for `prisma migrate dev`: `<db>_shadow` on the same server.
const shadowDatabaseUrl = migrationUrl ? new URL(migrationUrl) : undefined;
if (shadowDatabaseUrl) {
  shadowDatabaseUrl.pathname = `${shadowDatabaseUrl.pathname.replace(/\/$/, "")}_shadow`;
}

export default defineConfig({
  schema: "prisma/schema",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: migrationUrl,
    shadowDatabaseUrl: shadowDatabaseUrl?.toString(),
  },
});
