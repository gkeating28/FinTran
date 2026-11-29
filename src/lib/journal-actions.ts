"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { accessPointProblem, writeAccessPointSettings } from "@/lib/access-point-save";
import { ACCOUNTING_ACCOUNTS, JOURNAL_COLUMNS, journalCsvRows, type BatchDownloadLine } from "@/lib/journal";
import { requireCurrentOrganisation } from "@/lib/organisation-guard";
import { settingsOrganisation, settingsUrl } from "@/lib/org-settings";
import { createClient } from "@/lib/supabase/server";
import type { CsvCell } from "@/lib/export/safe-cell";

function text(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

/**
 * Saves the accounts the journal uses (each is a system role on a GL code), the ledger settings and the Access Point settings that
 * sit in the same form, and the date the journal export starts. Owners and admins only.
 *
 * It is several writes, and the database cannot do them as one. So everything that can be checked is checked before the first
 * write, and a write that still fails says what was already saved, so the page never reads as though nothing happened.
 */
export async function saveAccountingSettings(formData: FormData): Promise<void> {
  const current = await settingsOrganisation(formData);
  const to = (key: "error" | "message", value: string) => settingsUrl(current.organisationId, "accounting", key, value);
  const startDate = text(formData, "start_date");
  const goLive = text(formData, "ledger_start_date");
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (startDate && !datePattern.test(startDate)) redirect(to("error", "Enter the start date as a date."));
  if (formData.get("ledger_present") && goLive && !datePattern.test(goLive)) redirect(to("error", "Enter the go-live date as a date."));
  if (formData.get("ap_present")) {
    const problem = await accessPointProblem(current.organisationId, formData);
    if (problem) redirect(to("error", problem));
  }

  const supabase = await createClient();
  const saved: string[] = [];
  const fail = (message: string): never => redirect(to("error", saved.length > 0 ? `${message} Already saved: ${saved.join(", ")}.` : message));

  const holders = await supabase.from("gl_codes").select("id, system_role").eq("organisation_id", current.organisationId).not("system_role", "is", null);
  if (holders.error) fail("The accounting settings could not be saved.");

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
    if (roleError) fail(roleError.message || "The accounts could not be saved.");
    saved.push("the accounts");
  }

  // The ledger fields sit in the same form. A go-live date that is fixed (the opening journal is posted) is not sent.
  if (formData.get("ledger_present")) {
    const patch: { lock_exported: boolean; ledger_start_date?: string | null } = { lock_exported: formData.has("lock_exported") };
    if (formData.has("ledger_start_date")) patch.ledger_start_date = goLive || null;
    const ledger = await supabase.from("organisation_defaults").update(patch).eq("organisation_id", current.organisationId);
    if (ledger.error) fail(ledger.error.message || "The ledger settings could not be saved.");
    saved.push("the ledger settings");
  }

  const { error } = await supabase
    .from("accounting_settings")
    .upsert({ tenant_id: current.tenantId, organisation_id: current.organisationId, start_date: startDate || null }, { onConflict: "organisation_id" });
  if (error) fail(error.message || "The accounting settings could not be saved.");
  saved.push("the export start date");

  // The Access Point settings are on the same page and the same Save. What can be refused was checked above, so what is left is a
  // failed write.
  if (formData.get("ap_present")) {
    const problem = await writeAccessPointSettings(current.organisationId, current.tenantId, formData, null);
    if (problem) fail(`The Access Point settings were not saved. ${problem}`);
  }

  revalidatePath("/organisations");
  revalidatePath("/journal-export");
  revalidatePath("/gl-codes");
  redirect(to("message", "Saved."));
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
