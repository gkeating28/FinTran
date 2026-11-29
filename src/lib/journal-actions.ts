"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ACCOUNTING_ACCOUNTS, JOURNAL_COLUMNS, journalCsvRows, type BatchDownloadLine } from "@/lib/journal";
import { requireCurrentOrganisation } from "@/lib/organisation-guard";
import { settingsOrganisation, settingsUrl } from "@/lib/org-settings";
import { saveAccessPoint } from "@/lib/settings-actions";
import { createClient } from "@/lib/supabase/server";
import type { CsvCell } from "@/lib/export/safe-cell";

function text(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

/** Saves the accounts the journal uses (each is a system role on a GL code) and the date its history starts. Owners and admins only. */
export async function saveAccountingSettings(formData: FormData): Promise<void> {
  const current = await settingsOrganisation(formData);
  const startDate = text(formData, "start_date");
  if (startDate && !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) redirect(settingsUrl(current.organisationId, "accounting", "error", "Enter the start date as a date."));

  const supabase = await createClient();
  const holders = await supabase.from("gl_codes").select("id, system_role").eq("organisation_id", current.organisationId).not("system_role", "is", null);
  if (holders.error) redirect(settingsUrl(current.organisationId, "accounting", "error", "The accounting settings could not be saved."));

  // Every changed role goes in one call, so a refusal on one leaves all of them as they were.
  const roles: Record<string, string> = {};
  for (const account of ACCOUNTING_ACCOUNTS) {
    const chosen = text(formData, account.column);
    if (!chosen) continue;
    const holder = holders.data?.find((row) => row.system_role === account.role)?.id;
    if (holder !== chosen) roles[account.role] = chosen;
  }
  if (Object.keys(roles).length > 0) {
    const { error: roleError } = await supabase.rpc("set_system_roles", { p_organisation_id: current.organisationId, p_roles: roles });
    if (roleError) redirect(settingsUrl(current.organisationId, "accounting", "error", roleError.message || "The accounts could not be saved."));
  }

  // The ledger fields sit in the same form. A go-live date that is fixed (the opening journal is posted) is not sent.
  if (formData.get("ledger_present")) {
    const goLive = text(formData, "ledger_start_date");
    if (goLive && !/^\d{4}-\d{2}-\d{2}$/.test(goLive)) redirect(settingsUrl(current.organisationId, "accounting", "error", "Enter the go-live date as a date."));
    const patch: { lock_exported: boolean; ledger_start_date?: string | null } = { lock_exported: formData.has("lock_exported") };
    if (formData.has("ledger_start_date")) patch.ledger_start_date = goLive || null;
    const ledger = await supabase.from("organisation_defaults").update(patch).eq("organisation_id", current.organisationId);
    if (ledger.error) redirect(settingsUrl(current.organisationId, "accounting", "error", ledger.error.message || "The ledger settings could not be saved."));
  }

  const { error } = await supabase
    .from("accounting_settings")
    .upsert({ tenant_id: current.tenantId, organisation_id: current.organisationId, start_date: startDate || null }, { onConflict: "organisation_id" });
  if (error) redirect(settingsUrl(current.organisationId, "accounting", "error", error.message || "The accounting settings could not be saved."));

  revalidatePath("/organisations");
  revalidatePath("/journal-export");
  revalidatePath("/gl-codes");
  // The Access Point settings are on the same page and the same Save. It goes last because it ends in the redirect.
  if (formData.get("ap_present")) await saveAccessPoint(formData);
  redirect(settingsUrl(current.organisationId, "accounting", "message", "Saved."));
}

/** Makes a batch of everything not yet exported up to the date. The database refuses while anything cannot be journalled. */
export async function createJournalBatch(formData: FormData): Promise<void> {
  const current = await requireCurrentOrganisation(["owner", "admin"]);
  const upTo = text(formData, "up_to");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(upTo)) redirect("/journal-export?new=1&error=Choose%20the%20date%20to%20export%20up%20to.");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_journal_batch", { p_organisation_id: current.organisationId, p_up_to: upTo });
  if (error) redirect(`/journal-export?new=1&upTo=${upTo}&error=${encodeURIComponent(error.message)}`);

  const batch = await supabase.from("journal_batches").select("number").eq("id", data).maybeSingle();
  revalidatePath("/journal-export");
  redirect(`/journal-export?message=${encodeURIComponent(`Batch JB-${String(batch.data?.number ?? 0).padStart(4, "0")} was made. Download it to send it on.`)}`);
}

/** The CSV of a batch exactly as it was made. Downloading is recorded in the audit log. */
export async function journalBatchCsv(batchId: string): Promise<{ name: string; columns: string[]; rows: CsvCell[][] } | { error: string }> {
  await requireCurrentOrganisation(["owner", "admin"]);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("journal_batch_lines_for", { p_batch_id: batchId });
  if (error) return { error: error.message || "That batch could not be downloaded." };
  const lines = (data ?? []) as BatchDownloadLine[];
  return { name: lines[0]?.batch_number ?? "journal", columns: JOURNAL_COLUMNS, rows: journalCsvRows(lines) };
}
