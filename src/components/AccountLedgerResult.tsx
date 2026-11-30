"use client";

import Link from "next/link";
import DataGrid from "@/components/DataGrid";
import agedStyles from "@/components/AgedReport.module.css";
import styles from "@/components/OpsPage.module.css";
import { useRegion } from "@/components/useRegion";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/documents";
import { drCr } from "@/lib/ledger";

export type AccountLine = {
  id: string;
  entryId: string;
  number: number | null;
  date: string;
  reference: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
};

const cents = (value: number) => Math.round(value * 100);
const sortable = (value: number) => String(value + 1e9).padStart(16, "0");
const sum = (values: number[]) => values.reduce((total, value) => total + cents(value), 0) / 100;

/** The postings to one GL account, laid out like the other reports: a row of totals, then a grid with search, sorting, paging and an Excel export. */
export default function AccountLedgerResult({ lines, opening, closing }: { lines: AccountLine[]; opening: number; closing: number }) {
  const region = useRegion();
  return (
    <>
      <dl className={agedStyles.summary} aria-label="Totals">
        <div>
          <dt>Opening balance</dt>
          <dd>{drCr(cents(opening))}</dd>
        </div>
        <div>
          <dt>Debits</dt>
          <dd>{formatMoney(sum(lines.map((line) => line.debit)).toFixed(2))}</dd>
        </div>
        <div>
          <dt>Credits</dt>
          <dd>{formatMoney(sum(lines.map((line) => line.credit)).toFixed(2))}</dd>
        </div>
        <div className={agedStyles.total}>
          <dt>Closing balance</dt>
          <dd data-testid="enquiry-closing">{drCr(cents(closing))}</dd>
        </div>
      </dl>
      <DataGrid
        form="account-enquiry"
        rows={lines}
        searchPlaceholder="Search postings"
        searchText={(row) => `${row.number ?? ""} ${row.reference} ${row.description}`}
        emptyLabel="Nothing has been posted to this account in the range."
        initialSort={{ key: "date", direction: "asc" }}
        columns={[
          {
            key: "number",
            label: "No.",
            mono: true,
            sortValue: (row) => String(row.number ?? 0).padStart(10, "0"),
            render: (row) => <Link href={`/reports/general-ledger?open=${row.entryId}`}>{row.number}</Link>,
            exportValue: (row) => row.number,
          },
          {
            key: "date",
            label: "Date",
            sortValue: (row) => `${row.date}-${String(row.number ?? 0).padStart(10, "0")}`,
            render: (row) => formatDate(row.date, region),
            exportValue: (row) => row.date,
          },
          { key: "reference", label: "Reference", mono: true, sortValue: (row) => row.reference, render: (row) => row.reference },
          { key: "description", label: "Description", sortValue: (row) => row.description, render: (row) => row.description },
          {
            key: "debit",
            label: "Debit",
            mono: true,
            align: "right",
            sortValue: (row) => sortable(row.debit),
            render: (row) => (row.debit ? formatMoney(row.debit) : ""),
            exportValue: (row) => row.debit,
          },
          {
            key: "credit",
            label: "Credit",
            mono: true,
            align: "right",
            sortValue: (row) => sortable(row.credit),
            render: (row) => (row.credit ? formatMoney(row.credit) : ""),
            exportValue: (row) => row.credit,
          },
          {
            key: "balance",
            label: "Balance",
            mono: true,
            align: "right",
            sortValue: (row) => sortable(row.balance),
            render: (row) => drCr(cents(row.balance)),
            exportValue: (row) => row.balance,
          },
        ]}
        footer={(shown) => (
          <tr>
            <td colSpan={4}>{shown.length === lines.length ? "Total" : `Total of ${shown.length} shown`}</td>
            <td className={`${styles.mono} ${styles.numeric}`}>{formatMoney(sum(shown.map((row) => row.debit)).toFixed(2))}</td>
            <td className={`${styles.mono} ${styles.numeric}`}>{formatMoney(sum(shown.map((row) => row.credit)).toFixed(2))}</td>
            <td />
          </tr>
        )}
      />
    </>
  );
}
