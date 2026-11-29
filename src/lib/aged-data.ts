import { agedBasis, agedDate, agedReportFromParties, type AgedDirection, type AgedLine, type AgedPartySummary, type AgedReport } from "@/lib/aged";
import { getOrganisationScope } from "@/lib/data";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

type Rows<K extends keyof Database["public"]["Functions"]> = Database["public"]["Functions"][K]["Returns"];

/**
 * What is owed by customers (Sales) or to suppliers (Purchases), from posted documents with something still due and from
 * posted receipts or payments with something not yet applied, all in the home currency. The database bands it and sends one
 * row per party, so no limit applies and nothing is left out. Balances are as they stand now; the ageing date only moves an
 * amount between "not yet due" and the late bands.
 */
export async function getAgedReport(direction: AgedDirection, asOfParam?: string, basisParam?: string): Promise<{ report: AgedReport; error: string | null }> {
  const asOf = agedDate(asOfParam);
  const basis = agedBasis(basisParam);
  const empty = agedReportFromParties([], asOf, basis);
  const organisationId = await getOrganisationScope();
  if (!organisationId) return { report: empty, error: null };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("aged_report", { p_organisation_id: organisationId, p_direction: direction, p_as_of: asOf, p_basis: basis });
  if (error) return { report: empty, error: "The report could not be loaded." };

  const parties: AgedPartySummary[] = ((data ?? []) as Rows<"aged_report">).map((row) => ({
    id: row.party_key,
    party: row.party_name,
    current: Number(row.band_current),
    d30: Number(row.band_d30),
    d60: Number(row.band_d60),
    d90: Number(row.band_d90),
    over: Number(row.band_over),
    onAccount: Number(row.on_account),
    total: Number(row.total),
  }));
  return { report: agedReportFromParties(parties, asOf, basis), error: null };
}

/** The documents and unapplied payments behind one party's row, oldest first. Read when the row is opened. */
export async function getAgedLines(direction: AgedDirection, partyKey: string, asOfParam?: string, basisParam?: string): Promise<{ lines: AgedLine[]; error: string | null }> {
  const organisationId = await getOrganisationScope();
  if (!organisationId || !partyKey) return { lines: [], error: null };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("aged_lines", {
    p_organisation_id: organisationId,
    p_direction: direction,
    p_party_key: partyKey,
    p_as_of: agedDate(asOfParam),
    p_basis: agedBasis(basisParam),
  });
  if (error) return { lines: [], error: "The documents could not be loaded." };
  return {
    lines: ((data ?? []) as Rows<"aged_lines">).map((row) => ({
      id: row.id,
      kind: row.kind as AgedLine["kind"],
      typeCode: row.type_code,
      number: row.doc_number,
      partyId: partyKey,
      party: row.party_name,
      date: row.doc_date,
      dueDate: row.due_date,
      amount: Number(row.amount),
      days: row.days,
      band: row.band as AgedLine["band"],
    })),
    error: null,
  };
}
