/** Supabase direct host (db.*) is often unreachable from Vercel (IPv6). Prefer pooler URLs in production. */
export function databaseUrlLooksLikeDirectSupabaseHost(url: string): boolean {
  try {
    const host = new URL(url.replace(/^postgresql:\/\//, "postgres://")).hostname;
    return host.startsWith("db.") && host.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

export function databaseConnectionHint(error: unknown): string | null {
  const url = process.env.DATABASE_URL ?? "";
  if (databaseUrlLooksLikeDirectSupabaseHost(url)) {
    return (
      "DATABASE_URL points at Supabase direct host (db.*.supabase.co), which often fails on Vercel. " +
      "In Vercel → Settings → Environment Variables, set DATABASE_URL (and DIRECT_URL) to the Session or Transaction pooler URL from Supabase Dashboard → Connect."
    );
  }

  const message = error instanceof Error ? error.message : String(error);
  if (/P1001|P1017|Can't reach database|ECONNREFUSED|ETIMEDOUT/i.test(message)) {
    return (
      "The app cannot reach PostgreSQL. Confirm DATABASE_URL on Vercel matches your Supabase pooler connection string and that the database is running."
    );
  }
  if (/does not exist|P2021|column/i.test(message)) {
    return (
      "The database schema may be out of date. From your machine, run: npx prisma db push (with DATABASE_URL set to this production database)."
    );
  }
  return null;
}