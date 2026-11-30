import AccountEnquiryFilters from "@/components/AccountEnquiryFilters";
import AccountEnquiryResult from "@/components/AccountEnquiryResult";
import styles from "@/components/OpsPage.module.css";
import { getAgedLines } from "@/lib/aged-data";
import { todayInZone } from "@/lib/dates";
import { PARTY_PAGE, getPartyChoices, getPartyTransactions, type PartyKind } from "@/lib/ledger-data";

/** The earliest date the account is read from when the opening balance date is left blank: everything ever posted. */
const BEGINNING = "1900-01-01";

export type AccountEnquiryQuery = { kind: PartyKind; party: string; from: string; to: string; outstanding: boolean; basePath?: string };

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

  const range = { from: from || BEGINNING, to };
  const account = chosen && !outstanding ? await getPartyTransactions(kind, chosen.id, range, 1) : null;
  // A range longer than one read shows the first postings, but its closing balance is on the last one, so that is read as well.
  const truncated = account !== null && account.total > account.lines.length;
  const final = chosen && truncated ? await getPartyTransactions(kind, chosen.id, range, Math.ceil(account.total / PARTY_PAGE)) : null;
  const open = chosen && outstanding ? await getAgedLines(customer ? "Sales" : "Purchases", chosen.id, today) : null;
  const error = choiceError ?? account?.error ?? final?.error ?? open?.error ?? null;

  const label = (row: { code: string; description: string }) => `${row.code} ${row.description}`;
  const source = final && final.lines.length > 0 ? final : account;
  const last = source ? (source.lines.length > 0 ? source.lines[source.lines.length - 1].balance : source.opening) : 0;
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
      {chosen && (account || open) ? (
        <AccountEnquiryResult
          customer={customer}
          mode={outstanding ? "outstanding" : "postings"}
          lines={(account?.lines ?? []).map((line) => ({
            id: line.id,
            entryId: line.entryId,
            number: line.number,
            date: line.date,
            typeCode: line.typeCode,
            documentId: line.sourceHeaderId ?? line.sourcePaymentId,
            exchangeDifference: line.sourceType === "allocation",
            reference: line.sourceRef,
            description: line.description,
            debit: line.debit,
            credit: line.credit,
            balance: line.balance,
          }))}
          outstanding={(open?.lines ?? []).map((line) => ({
            id: line.id,
            typeCode: line.typeCode,
            onAccount: line.kind === "on_account",
            number: line.number,
            date: line.date,
            dueDate: line.dueDate,
            amount: line.amount,
          }))}
          opening={account?.opening ?? 0}
          closing={last}
          from={from}
          total={account?.total ?? 0}
        />
      ) : null}
    </section>
  );
}
