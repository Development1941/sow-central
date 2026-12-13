import "dotenv/config";
import pg from "pg";

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000,
});

await client.connect();
const tables = await client.query(
  `select tablename from pg_tables where schemaname='public' order by 1`
);
console.log(
  "tables",
  tables.rows.map((r) => r.tablename)
);
const cols = await client.query(
  `select column_name from information_schema.columns
   where table_schema='public' and table_name='Sow'
   order by ordinal_position`
);
console.log(
  "Sow cols",
  cols.rows.map((r) => r.column_name)
);
await client.end();
