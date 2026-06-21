import "dotenv/config";
import path from "node:path";
import { defineConfig } from "prisma/config";

let url = process.env.DATABASE_URL || `file:${path.join(__dirname, "prisma", "dev.db")}`;

// Prisma CLI needs https:// for Turso, not libsql://
if (url.startsWith("libsql://")) {
  url = url.replace("libsql://", "https://");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: { url },
});
