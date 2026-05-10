import { readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import "dotenv/config";

const { Client } = pg;

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is required");
  }

  const files = [
    join(process.cwd(), "database", "schema.sql"),
    join(process.cwd(), "database", "002_extended_schema.sql"),
  ];

  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    for (const sqlPath of files) {
      const sql = readFileSync(sqlPath, "utf8");
      await client.query(sql);
      console.log(`Applied: ${sqlPath}`);
    }
    console.log("All migrations finished.");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
