"use server";

import type { AgedDirection, AgedLine } from "@/lib/aged";
import { getAgedLines } from "@/lib/aged-data";

/** The documents behind one party's row on the ageing report. Read only: the database checks the caller belongs to the organisation. */
export async function loadAgedLines(direction: AgedDirection, partyKey: string, asOf: string, basis: string): Promise<{ lines: AgedLine[]; error: string | null }> {
  if (direction !== "Sales" && direction !== "Purchases") return { lines: [], error: "The documents could not be loaded." };
  if (typeof partyKey !== "string" || partyKey.length === 0 || partyKey.length > 200) return { lines: [], error: "The documents could not be loaded." };
  return getAgedLines(direction, partyKey, String(asOf), String(basis));
}
