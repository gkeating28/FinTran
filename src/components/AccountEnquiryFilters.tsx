"use client";

import Link from "next/link";
import { useState } from "react";
import OptionLookup from "@/components/OptionLookup";
import agedStyles from "@/components/AgedReport.module.css";
import styles from "@/components/OpsPage.module.css";

type Party = { id: string; label: string };

/**
 * The choices for an account enquiry: customer or supplier, which account, the date its balance starts from, the date to, and
 * whether to list only what is still outstanding. It is a plain form that sends them in the address, so a result can be linked to.
 */
export default function AccountEnquiryFilters({
  kind: initialKind,
  party: initialParty,
  from,
  to,
  outstanding: initialOutstanding,
  customers,
  suppliers,
}: {
  kind: "customer" | "supplier";
  party: string;
  from: string;
  to: string;
  outstanding: boolean;
  customers: Party[];
  suppliers: Party[];
}) {
  const [kind, setKind] = useState(initialKind);
  const [party, setParty] = useState(initialParty);
  const [outstanding, setOutstanding] = useState(initialOutstanding);

  return (
    <form className={`${styles.panel} ${agedStyles.filters}`} style={{ padding: "12px 14px" }} method="get" action="/reports/account-enquiry">
      <label>
        Account type
        <select
          name="kind"
          value={kind}
          onChange={(event) => {
            setKind(event.target.value as "customer" | "supplier");
            setParty("");
          }}
        >
          <option value="customer">Customer</option>
          <option value="supplier">Supplier</option>
        </select>
      </label>
      <div className={agedStyles.lookupField}>
        <span>Account</span>
        <OptionLookup
          key={kind}
          name="party"
          label={kind === "customer" ? "Customer" : "Supplier"}
          options={(kind === "customer" ? customers : suppliers).map((row) => ({ value: row.id, label: row.label }))}
          value={party}
          onChange={setParty}
          noneLabel={null}
        />
      </div>
      {outstanding ? null : (
        <>
          <label>
            Balance from
            <input type="date" name="from" defaultValue={from} />
          </label>
          <label>
            To
            <input type="date" name="to" defaultValue={to} />
          </label>
        </>
      )}
      <label className={agedStyles.checkField}>
        <input type="checkbox" name="outstanding" value="1" checked={outstanding} onChange={(event) => setOutstanding(event.target.checked)} />
        Outstanding items only
      </label>
      <div className={agedStyles.filterActions}>
        <button className={styles.primary} type="submit" disabled={!party}>
          Show
        </button>
        <Link className={styles.quiet} href="/reports/account-enquiry">
          Clear
        </Link>
      </div>
    </form>
  );
}
