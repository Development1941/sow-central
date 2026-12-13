import "dotenv/config";
import pg from "pg";

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000,
});

const sql = `
ALTER TABLE "Sow"
  ADD COLUMN IF NOT EXISTS "businessRequirements" TEXT NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS "technology" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "databaseUsed" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "summaryFlow" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "features" TEXT NOT NULL DEFAULT '';
`;

try {
  await client.connect();
  await client.query(sql);
  const check = await client.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = 'Sow'
      AND column_name IN ('businessRequirements','technology','databaseUsed','summaryFlow','features')
    ORDER BY column_name;
  `);
  console.log("SOW columns ready:", check.rows.map((r) => r.column_name));
} finally {
  await client.end().catch(() => {});
}
