import { randomUUID } from "crypto";
import path from "path";
import { SOW_BUCKET, supabase } from "@/lib/supabase";

export async function saveUpload(file: File): Promise<{
  fileName: string;
  filePath: string;
  mimeType: string;
  sizeBytes: number;
}> {
  const ext = path.extname(file.name) || "";
  const stored = `${randomUUID()}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const mimeType = file.type || "application/octet-stream";

  const { error } = await supabase.storage.from(SOW_BUCKET).upload(stored, buffer, {
    contentType: mimeType,
    upsert: false,
  });

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  return {
    fileName: file.name,
    filePath: stored,
    mimeType,
    sizeBytes: buffer.length,
  };
}

export async function removeUpload(storedName: string | null | undefined) {
  if (!storedName) return;
  await supabase.storage.from(SOW_BUCKET).remove([storedName]);
}

export async function getUploadSignedUrl(storedName: string, expiresIn = 3600) {
  const { data, error } = await supabase.storage
    .from(SOW_BUCKET)
    .createSignedUrl(storedName, expiresIn);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || "Could not create file URL");
  }

  return data.signedUrl;
}

export function getUploadPublicUrl(storedName: string) {
  const { data } = supabase.storage.from(SOW_BUCKET).getPublicUrl(storedName);
  return data.publicUrl;
}
