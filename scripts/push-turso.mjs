import { createClient } from "@libsql/client";
import { readFileSync } from "fs";

const client = createClient({
  url: process.env.DATABASE_URL,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

const sql = readFileSync("prisma/migration.sql", "utf-8");

// Split on semicolons that end a statement (followed by newline or EOF)
const statements = [];
let current = "";
for (const line of sql.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("--")) continue;
  current += " " + trimmed;
  if (trimmed.endsWith(";")) {
    statements.push(current.trim().replace(/;$/, ""));
    current = "";
  }
}
if (current.trim()) statements.push(current.trim());

console.log(`Executing ${statements.length} statements...`);

for (const stmt of statements) {
  try {
    await client.execute(stmt);
    const preview = stmt.substring(0, 70).replace(/\s+/g, " ");
    console.log(`  OK: ${preview}...`);
  } catch (e) {
    console.error(`  FAIL: ${e.message}`);
  }
}

console.log("Done!");
