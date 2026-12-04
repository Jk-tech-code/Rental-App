import { createClient } from "@/lib/supabase/server";
import { requireSessionUser } from "@/lib/auth";

export interface UploadDocumentInput {
  tenancyId: string;
  file: File;
  type: string;
}

export interface UploadDocumentOutput {
  success?: boolean;
  signedUrl?: string;
  error?: string;
}

/**
 * Uploads a tenancy document to private Supabase storage and returns a signed URL.
 * Only landlords and super admins can upload documents.
 */
export async function uploadDocument(input: UploadDocumentInput): Promise<UploadDocumentOutput> {
  const user = await requireSessionUser();
  if (user.role !== "landlord" && user.role !== "super_admin") {
    return { error: "Only a landlord or super admin can upload documents" };
  }

  const supabase = await createClient();

  const { data: tenancy } = await supabase
    .from("tenancies")
    .select("landlord_id")
    .eq("id", input.tenancyId)
    .single();
  if (!tenancy) return { error: "Tenancy not found" };
  if (user.role === "landlord" && !user.landlordIds.includes(tenancy.landlord_id)) {
    return { error: "Not authorized for this tenancy" };
  }

  const storagePath = `${tenancy.landlord_id}/${input.tenancyId}/${input.type}/${Date.now()}_${input.file.name}`;

  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(storagePath, input.file, { upsert: false, contentType: input.file.type });
  if (uploadError) return { error: "Could not upload document" };

  const { data: signedUrlData, error: urlError } = await supabase.storage
    .from("documents")
    .createSignedUrl(storagePath, 60 * 60 * 24 * 365); // 1 year
  if (urlError || !signedUrlData) return { error: "Could not create signed URL" };

  await supabase.from("documents").insert({
    landlord_id: user.landlordIds[0],
    tenancy_id: input.tenancyId,
    type: input.type,
    storage_path: storagePath,
    uploaded_by: (await requireSessionUser()).id,
  });

  return { success: true, signedUrl: signedUrlData.signedUrl };
}
