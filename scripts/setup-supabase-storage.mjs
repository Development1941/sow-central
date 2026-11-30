import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const BUCKET = "sow-documents";

async function main() {
  await prisma.$executeRawUnsafe(`
    insert into storage.buckets (id, name, public, file_size_limit)
    values ('sow-documents', 'sow-documents', true, 52428800)
    on conflict (id) do update
      set public = excluded.public,
          file_size_limit = excluded.file_size_limit
  `);

  await prisma.$executeRawUnsafe(`
    do $$
    begin
      if not exists (
        select 1 from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and policyname = 'sow_documents_select'
      ) then
        create policy sow_documents_select
          on storage.objects for select
          to public
          using (bucket_id = 'sow-documents');
      end if;

      if not exists (
        select 1 from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and policyname = 'sow_documents_insert'
      ) then
        create policy sow_documents_insert
          on storage.objects for insert
          to public
          with check (bucket_id = 'sow-documents');
      end if;

      if not exists (
        select 1 from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and policyname = 'sow_documents_update'
      ) then
        create policy sow_documents_update
          on storage.objects for update
          to public
          using (bucket_id = 'sow-documents');
      end if;

      if not exists (
        select 1 from pg_policies
        where schemaname = 'storage'
          and tablename = 'objects'
          and policyname = 'sow_documents_delete'
      ) then
        create policy sow_documents_delete
          on storage.objects for delete
          to public
          using (bucket_id = 'sow-documents');
      end if;
    end $$
  `);

  console.log("Bucket + storage policies created via Postgres.");

  if (!url || !key) {
    console.warn("Skipping Storage API probe (missing Supabase URL/key).");
    return;
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const probe = `__probe_${Date.now()}.txt`;
  const payload = Buffer.from("sow-central-ok");
  const { error: upErr } = await supabase.storage.from(BUCKET).upload(probe, payload, {
    contentType: "text/plain",
    upsert: true,
  });

  if (upErr) {
    console.error("Probe upload failed:", upErr.message);
    process.exit(1);
  }

  const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(probe);
  const check = await fetch(pub.publicUrl);
  await supabase.storage.from(BUCKET).remove([probe]);

  if (!check.ok) {
    console.warn(`Write OK; public read returned ${check.status} (app still uses signed URLs).`);
  } else {
    console.log("Storage ready: upload + public read verified.");
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
