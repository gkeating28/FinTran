import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import styles from "@/components/OpsPage.module.css";
import { getWorkspace } from "@/lib/data";
import { todayInZone } from "@/lib/dates";
import { formatMoney } from "@/lib/documents";
import { yearToDate } from "@/lib/ledger";
import { PARTY_PAGE, getPartyTransactions, type PartyKind } from "@/lib/ledger-data";
import { canManage } from "@/lib/types";

export const metadata = { title: "Customer or supplier account" };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A customer's or supplier's account: what the ledger holds against them on the control account, line by line. */
export default async function PartyLedgerPage({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string; id: string }>;
  searchParams: Promise<{ from?: string; to?: string; page?: string }>;
}) {
  const workspace = await getWorkspace();
  if (workspace.status === "signed-out") redirect("/login");
  if (workspace.status !== "ready") redirect("/");
  if (!canManage(workspace.current.role)) redirect("/");

  const { kind: rawKind, id } = await params;
  if ((rawKind !== "customer" && rawKind !== "supplier") || !UUID.test(id)) notFound();
  const kind: PartyKind = rawKind;
  const query = await searchParams;
  const range = yearToDate(todayInZone());
  const from = DATE.test(query.from ?? "") ? (query.from as string) : range.from;
  const to = DATE.test(query.to ?? "") ? (query.to as string) : range.to;
  const page = Math.max(Number.parseInt(query.page ?? "1", 10) || 1, 1);

  const account = await getPartyTransactions(kind, id, { from, to }, page);
  if (!account.error && !account.party) notFound();
  const customer = kind === "customer";
  const last = account.lines.length > 0 ? account.lines[account.lines.length - 1].balance : account.opening;
  const pages = Math.max(Math.ceil(account.total / PARTY_PAGE), 1);
  const link = (target: number) => `/reports/party-ledger/${kind}/${id}?${new URLSearchParams({ from, to, page: String(target) }).toString()}`;
  // Debits and credits are shown as the ledger has them. The balance is what is owed, so it never needs a Dr or Cr.
  const owed = (value: number) => (value === 0 ? "0.00" : formatMoney(value.toFixed(2)));

  return (
    <section className={styles.stack}>
      <div>
        <h1 className={styles.heading}>{account.party ? `${account.party.code} ${account.party.description}` : customer ? "Customer account" : "Supplier account"}</h1>
        <p className={styles.lede}>
          {from} to {to}. The balance is what {customer ? "this customer owes" : "is owed to this supplier"}.
        </p>
      </div>
      {account.error ? (
        <p className={styles.alert} role="alert">
          {account.error}
        </p>
      ) : null}
      <form className={styles.partyFields} method="get" action={`/reports/party-ledger/${kind}/${id}`}>
        <label className={styles.field}>
          From
          <input type="date" name="from" defaultValue={from} required />
        </label>
        <label className={styles.field}>
          To
          <input type="date" name="to" defaultValue={to} required />
        </label>
        <div className={`${styles.modalActions} ${styles.wide}`}>
          <span className={styles.actionStart} />
          <Link className={styles.quiet} href={customer ? "/reports/aged-debtors" : "/reports/aged-creditors"}>
            {customer ? "Aged debtors" : "Aged creditors"}
          </Link>
          <button className={styles.primary} type="submit">
            Show
          </button>
        </div>
      </form>
      <div className={styles.tableScroll}>
        <table className={styles.table} aria-label={customer ? "Customer account" : "Supplier account"}>
          <thead>
            <tr>
              <th>No.</th>
              <th>Date</th>
              <th>Document</th>
              <th>Reference</th>
              <th>Description</th>
              <th className={styles.numeric}>Debit</th>
              <th className={styles.numeric}>Credit</th>
              <th className={styles.numeric}>Balance</th>
            </tr>
          </thead>
          <tbody>
            {page === 1 ? (
              <tr>
                <td colSpan={7}>Balance brought forward</td>
                <td className={`${styles.mono} ${styles.numeric}`}>{owed(account.opening)}</td>
              </tr>
            ) : null}
            {account.lines.length === 0 ? (
              <tr>
                <td colSpan={8}>Nothing has been posted to this account in the range.</td>
              </tr>
            ) : null}
            {account.lines.map((line) => {
              const sourceId = line.sourceHeaderId ?? line.sourcePaymentId;
              return (
                <tr key={line.id}>
                  <td className={styles.mono}>
                    <Link href={`/reports/general-ledger?open=${line.entryId}`}>{line.number}</Link>
                  </td>
                  <td className={styles.mono}>{line.date}</td>
                  <td>
                    {line.typeCode && sourceId ? <Link href={`/transactions/${encodeURIComponent(line.typeCode)}?open=${sourceId}`}>{line.typeCode}</Link> : line.sourceType === "allocation" ? "Exchange difference" : ""}
                  </td>
                  <td className={styles.mono}>{line.sourceRef}</td>
                  <td>{line.description}</td>
                  <td className={`${styles.mono} ${styles.numeric}`}>{line.debit ? formatMoney(line.debit) : ""}</td>
                  <td className={`${styles.mono} ${styles.numeric}`}>{line.credit ? formatMoney(line.credit) : ""}</td>
                  <td className={`${styles.mono} ${styles.numeric}`}>{owed(line.balance)}</td>
                </tr>
              );
            })}
          </tbody>
          {page >= pages ? (
            <tfoot>
              <tr>
                <td colSpan={7}>Closing balance</td>
                <td className={`${styles.mono} ${styles.numeric}`} data-testid="party-closing">
                  {owed(last)}
                </td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
      {pages > 1 ? (
        <p className={styles.panelMeta}>
          Page {Math.min(page, pages)} of {pages}, {account.total} lines.{" "}
          {page > 1 ? <Link href={link(page - 1)}>Previous</Link> : null}
          {page > 1 && page < pages ? " " : null}
          {page < pages ? <Link href={link(page + 1)}>Next</Link> : null}
        </p>
      ) : null}
    </section>
  );
}
