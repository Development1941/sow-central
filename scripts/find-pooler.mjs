/**
 * Helper to discover a working Supabase session pooler host.
 * Usage: set DATABASE_PASSWORD and PROJECT_REF env vars, then:
 *   node scripts/find-pooler.mjs
 */
import pg from "pg";
import dns from "dns/promises";

const password = encodeURIComponent(process.env.DATABASE_PASSWORD || "");
const ref = process.env.PROJECT_REF || "";

if (!password || !ref) {
  console.error("Set DATABASE_PASSWORD and PROJECT_REF env vars first.");
  process.exit(1);
}

const regions = [
  "ap-southeast-1",
  "ap-south-1",
  "ap-northeast-1",
  "us-east-1",
  "eu-west-1",
  "eu-central-1",
];

const hosts = regions.flatMap((r) => [
  `aws-0-${r}.pooler.supabase.com`,
  `aws-1-${r}.pooler.supabase.com`,
]);

for (const host of hosts) {
  try {
    await dns.lookup(host, { family: 4 });
  } catch {
    continue;
  }

  const url = `postgresql://postgres.${ref}:${password}@${host}:5432/postgres`;
  const c = new pg.Client({
    connectionString: url,
    connectionTimeoutMillis: 6000,
    ssl: { rejectUnauthorized: false },
  });
  try {
    await c.connect();
    console.log("OK", host);
    await c.end();
    process.exit(0);
  } catch (e) {
    console.log("FAIL", host, e.message);
    try {
      await c.end();
    } catch {
      /* ignore */
    }
  }
}

process.exit(1);
