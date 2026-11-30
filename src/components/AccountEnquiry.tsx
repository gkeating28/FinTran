import Link from "next/link";
import AccountEnquiryFilters from "@/components/AccountEnquiryFilters";
import styles from "@/components/OpsPage.module.css";
import { getAgedLines } from "@/lib/aged-data";
import { todayInZone } from "@/lib/dates";
import { formatMoney } from "@/lib/documents";
import { PARTY_PAGE, getPartyChoices, getPartyTransactions, type PartyKind } from "@/lib/ledger-data";

/** The earliest date the account is read from when the opening balance date is left blank: everything ever posted. */
const BEGINNING = "1900-01-01";

export type AccountEnquiryQuery = { kind: PartyKind; party: string; from: string; to: string; outstanding: boolean; page: number; basePath?: string };

/**
 * A customer's or supplier's account. Chosen at the top, then either every posting to it on the debtors or creditors control
 * account with a running balance, starting from the balance on a chosen date, or only what is still outstanding: the invoices
 * and credit notes not yet settled and the payments not yet applied. Owners and admins only, like the ledger it reads.
 */
export default async function AccountEnquiry({ query }: { query: AccountEnquiryQuery }) {
  const { kind, party, outstanding } = query;
  const basePath = query.basePath ?? "/reports/account-enquiry";
  const customer = kind === "customer";
  const today = todayInZone();
  const to = query.to || today;
  const from = query.from;

  const [customers, suppliers] = await Promise.all([getPartyChoices("customer"), getPartyChoices("supplier")]);
  const choices = (customer ? customers : suppliers).parties;
  const chosen = choices.find((row) => row.id === party) ?? null;
  const choiceError = customers.error ?? suppliers.error;

  const account = chosen && !outstanding ? await getPartyTransactions(kind, chosen.id, { from: from || BEGINNING, to }, query.page) : null;
  const open = chosen && outstanding ? await getAgedLines(customer ? "Sales" : "Purchases", chosen.id, today) : null;
  const error = choiceError ?? account?.error ?? open?.error ?? null;

  const owed = (value: number) => (value === 0 ? "0.00" : formatMoney(value.toFixed(2)));
  const label = (row: { code: string; description: string }) => `${row.code} ${row.description}`;
  const last = account ? (account.lines.length > 0 ? account.lines[account.lines.length - 1].balance : account.opening) : 0;
  const pages = account ? Math.max(Math.ceil(account.total / PARTY_PAGE), 1) : 1;
  const page = Math.min(query.page, pages);
  const link = (target: number) =>
    `${basePath}?${new URLSearchParams({ kind, party, ...(from ? { from } : {}), to, page: String(target) }).toString()}`;
  const outstandingTotal = open ? open.lines.reduce((sum, line) => sum + line.amount, 0) : 0;
  const lede = !chosen
    ? "Choose a customer or a supplier to see everything posted to the account."
    : outstanding
      ? `What is still outstanding on this ${customer ? "customer" : "supplier"}'s account today.`
      : `${from ? `From the balance on ${from} to ${to}.` : `Everything posted up to ${to}.`} The balance is what ${customer ? "this customer owes" : "is owed to this supplier"}.`;

  return (
    <section className={styles.stack}>
      <div>
        <h1 className={styles.heading}>{chosen ? label(chosen) : "Account enquiry"}</h1>
        <p className={styles.lede}>{lede}</p>
      </div>
      {error ? (
        <p className={styles.alert} role="alert">
          {error}
        </p>
      ) : null}
      <AccountEnquiryFilters
        key={`${kind}-${party}-${outstanding}`}
        kind={kind}
        party={chosen ? chosen.id : ""}
        from={from}
        to={to}
        outstanding={outstanding}
        basePath={basePath}
        customers={customers.parties.map((row) => ({ id: row.id, label: label(row) }))}
        suppliers={suppliers.parties.map((row) => ({ id: row.id, label: label(row) }))}
      />
      {account ? (
        <>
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
                {from && page === 1 ? (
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
                        {line.typeCode && sourceId ? (
                          <Link href={`/transactions/${encodeURIComponent(line.typeCode)}?open=${sourceId}`}>{line.typeCode}</Link>
                        ) : line.sourceType === "allocation" ? (
                          "Exchange difference"
                        ) : (
                          ""
                        )}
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
              Page {page} of {pages}, {account.total} lines. {page > 1 ? <Link href={link(page - 1)}>Previous</Link> : null}
              {page > 1 && page < pages ? " " : null}
              {page < pages ? <Link href={link(page + 1)}>Next</Link> : null}
            </p>
          ) : null}
        </>
      ) : null}
      {open ? (
        <div className={styles.tableScroll}>
          <table className={styles.table} aria-label={`Outstanding on the ${customer ? "customer" : "supplier"} account`}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Document</th>
                <th>Number</th>
                <th>Due</th>
                <th className={styles.numeric}>Outstanding</th>
              </tr>
            </thead>
            <tbody>
              {open.lines.length === 0 ? (
                <tr>
                  <td colSpan={5}>Nothing is outstanding on this account.</td>
                </tr>
              ) : null}
              {open.lines.map((line) => (
                <tr key={`${line.kind}-${line.id}`}>
                  <td className={styles.mono}>{line.date}</td>
                  <td>
                    {line.typeCode ? <Link href={`/transactions/${encodeURIComponent(line.typeCode)}?open=${line.id}`}>{line.typeCode}</Link> : ""}
                    {line.kind === "on_account" ? " on account" : ""}
                  </td>
                  <td className={styles.mono}>{line.number}</td>
                  <td className={styles.mono}>{line.dueDate ?? ""}</td>
                  <td className={`${styles.mono} ${styles.numeric}`}>{owed(line.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4}>Total outstanding</td>
                <td className={`${styles.mono} ${styles.numeric}`} data-testid="party-outstanding">
                  {owed(outstandingTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      ) : null}
    </section>
  );
}
