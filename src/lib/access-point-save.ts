import { saveSecret } from "@/lib/secret-store";
import { createClient } from "@/lib/supabase/server";

function text(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

/**
 * What stops the Access Point settings being saved, found before anything is written. A save that also saves other settings
 * asks this first, so a refusal here leaves all of them as they were.
 */
export async function accessPointProblem(organisationId: string, formData: FormData): Promise<string | null> {
  const supabase = await createClient();
  if ((text(formData, "environment") || "sandbox") === "production") {
    const defaults = await supabase.from("organisation_defaults").select("peppol_id").eq("organisation_id", organisationId).maybeSingle();
    if (!(defaults.data as { peppol_id?: string } | null)?.peppol_id) return "Add a Peppol ID before using production.";
  }
  const existing = await supabase.from("access_point_settings").select("participant_registered, provider_code").eq("organisation_id", organisationId).maybeSingle();
  const row = existing.data as { participant_registered?: boolean; provider_code?: string } | null;
  const provider = text(formData, "provider") || "mock";
  if (row?.participant_registered && row.provider_code && row.provider_code !== provider) {
    return "Deregister the Peppol ID with the current provider before switching.";
  }
  return null;
}

/** Writes the Access Point settings, and the result of a connection test when there is one. Returns the message when it fails. */
export async function writeAccessPointSettings(
  organisationId: string,
  tenantId: string,
  formData: FormData,
  test: { ok: boolean; message: string } | null,
): Promise<string | null> {
  const problem = await accessPointProblem(organisationId, formData);
  if (problem) return problem;
  const supabase = await createClient();
  const existing = await supabase.from("access_point_settings").select("webhook_token").eq("organisation_id", organisationId).maybeSingle();
  const row = existing.data as { webhook_token?: string } | null;
  const apiKey = text(formData, "apiKey");
  if (apiKey) {
    const saved = await saveSecret(organisationId, "ap_api_key", apiKey);
    if (saved.error) return saved.error;
  }
  const webhookSecret = text(formData, "webhookSecret");
  if (webhookSecret) {
    const saved = await saveSecret(organisationId, "ap_webhook_secret", webhookSecret);
    if (saved.error) return saved.error;
  }
  const { error } = await supabase.from("access_point_settings").upsert({
    organisation_id: organisationId,
    tenant_id: tenantId,
    provider_code: text(formData, "provider") || "mock",
    environment: text(formData, "environment") || "sandbox",
    config: { baseUrl: text(formData, "baseUrl"), accountId: text(formData, "accountId") },
    webhook_token: row?.webhook_token || crypto.randomUUID().replace(/-/g, ""),
    ...(test
      ? { status: test.ok ? "verified" : "configured", last_test_at: new Date().toISOString(), last_test_result: test.message }
      : {}),
  });
  return error ? error.message : null;
}
