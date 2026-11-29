import { requireOrganisationMember } from "@/lib/organisation-guard";
import { encryptSecret, secretHint, type SecretKind } from "@/lib/secrets";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";

/** Keeps a secret of an organisation, encrypted, for an owner or admin. The value is never read back, only its last characters. */
export async function saveSecret(organisationId: string, kind: SecretKind, value: string): Promise<ActionState> {
  await requireOrganisationMember(organisationId, ["owner", "admin"]);
  if (!value) return { error: "Enter a value." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_organisation_secret", {
    p_organisation_id: organisationId,
    p_kind: kind,
    p_ciphertext: encryptSecret(value, organisationId, kind),
    p_hint: secretHint(value),
  });
  if (error) return { error: "The secret could not be saved." };
  return { message: "Saved." };
}
