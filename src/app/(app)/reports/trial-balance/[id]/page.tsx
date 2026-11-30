import { notFound, redirect } from "next/navigation";
import AccountLedgerResult from "@/components/AccountLedgerResult";
import styles from "@/components/OpsPage.module.css";
import { getWorkspace } from "@/lib/data";
import { todayInZone } from "@/lib/dates";
import { yearToDate } from "@/lib/ledger";
import { getAccountEnquiry } from "@/lib/ledger-data";
import { canManage } from "@/lib/types";

export const metadata = { title: "Account enquiry" };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AccountEnquiryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string; to?: string; dept?: string; cc?: string }>;
}) {
  const workspace = await getWorkspace();
  if (workspace.status === "signed-out") redirect("/login");
  if (workspace.status !== "ready") redirect("/");
  if (!canManage(workspace.current.role)) redirect("/");

  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const query = await searchParams;
  const range = yearToDate(todayInZone());
  const from = DATE.test(query.from ?? "") ? (query.from as string) : range.from;
  const to = DATE.test(query.to ?? "") ? (query.to as string) : range.to;
  const departmentId = UUID.test(query.dept ?? "") ? (query.dept as string) : "";
  const costCentreId = UUID.test(query.cc ?? "") ? (query.cc as string) : "";

  const enquiry = await getAccountEnquiry(id, { from, to, departmentId, costCentreId });
  if (!enquiry.error && !enquiry.account) notFound();
  const closing = enquiry.lines.length > 0 ? enquiry.lines[enquiry.lines.length - 1].balance : enquiry.opening;

  return (
    <section className={styles.stack}>
      <div>
        <h1 className={styles.heading}>
          {enquiry.account ? `${enquiry.account.code} ${enquiry.account.description}` : "Account enquiry"}
        </h1>
        <p className={styles.lede}>
          {from} to {to}.
        </p>
      </div>
      {enquiry.error ? (
        <p className={styles.alert} role="alert">
          {enquiry.error}
        </p>
      ) : null}
      {enquiry.account ? (
        <AccountLedgerResult
          lines={enquiry.lines.map((line) => ({
            id: line.id,
            entryId: line.entryId,
            number: line.number,
            date: line.date,
            reference: line.sourceRef,
            description: line.description,
            debit: line.debit,
            credit: line.credit,
            balance: line.balance,
          }))}
          opening={enquiry.opening}
          closing={closing}
        />
      ) : null}
    </section>
  );
}
