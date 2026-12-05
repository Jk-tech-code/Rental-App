"use server";

import { revalidatePath } from "next/cache";

import type { ActionState } from "@/features/auth/action-state";
import { requireSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

import { parseImportFile, validateImportRows } from "./parser";

export interface ImportResult extends ActionState {
  created?: number;
  errors?: Array<{ row: number; messages: string[] }>;
}

export async function importBulkRows(
  _state: ActionState,
  formData: FormData,
): Promise<ImportResult> {
  const user = await requireSessionUser();
  if (user.role !== "landlord" && user.role !== "super_admin") {
    return { error: "Only a landlord or super admin can import data" };
  }
  if (!user.landlordIds.length) {
    return { error: "No landlord association found" };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a CSV file to import" };
  }

  let rawRows;
  try {
    rawRows = await parseImportFile(Buffer.from(await file.arrayBuffer()), file.name);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not read the file" };
  }

  const { rows, errors } = validateImportRows(rawRows);
  if (errors.length > 0 || rows.length === 0) {
    return { errors, error: errors.length > 0 ? "Fix the highlighted rows" : "No rows found" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("bulk_import_tenancies", {
    p_landlord_id: user.landlordIds[0],
    p_rows: rows as unknown as Json,
  });
  if (error) return { error: error.message || "Import failed" };

  revalidatePath("/units");
  revalidatePath("/tenants");
  revalidatePath("/dashboard");
  return { success: true, created: (data as { created?: number })?.created ?? rows.length };
}
