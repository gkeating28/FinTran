import { notFound, redirect } from "next/navigation";
import AccountEnquiry from "@/components/AccountEnquiry";
import { getWorkspace } from "@/lib/data";
import { todayInZone } from "@/lib/dates";
import { yearToDate } from "@/lib/ledger";
import { canManage } from "@/lib/types";

export const metadata = { title: "Customer or supplier account" };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A customer's or supplier's account opened from an ageing report, so Back goes there. It is the account enquiry with the account
 * already chosen, and it opens on this year so far.
 */
export default async function PartyLedgerPage({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string; id: string }>;
  searchParams: Promise<{ from?: string; to?: string; outstanding?: string; page?: string }>;
}) {
  const workspace = await getWorkspace();
  if (workspace.status === "signed-out") redirect("/login");
  if (workspace.status !== "ready") redirect("/");
  if (!canManage(workspace.current.role)) redirect("/");

  const { kind, id } = await params;
  if ((kind !== "customer" && kind !== "supplier") || !UUID.test(id)) notFound();
  const query = await searchParams;
  const range = yearToDate(todayInZone());
  return (
    <AccountEnquiry
      query={{
        kind,
        party: id,
        // This year so far is only the opening view. A balance date left blank in the form is kept blank, to list every posting.
        from: query.from === undefined ? range.from : DATE.test(query.from) ? query.from : "",
        to: DATE.test(query.to ?? "") ? (query.to as string) : range.to,
        outstanding: query.outstanding === "1",
        basePath: `/reports/party-ledger/${kind}/${id}`,
        page: Math.max(Number.parseInt(query.page ?? "1", 10) || 1, 1),
      }}
    />
  );
}
