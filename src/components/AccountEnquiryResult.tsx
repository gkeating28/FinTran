"use client";

import Link from "next/link";
import DataGrid from "@/components/DataGrid";
import agedStyles from "@/components/AgedReport.module.css";
import styles from "@/components/OpsPage.module.css";
import { useRegion } from "@/components/useRegion";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/documents";

export type EnquiryLine = {
  id: string;
  entryId: string;
  number: number | null;
  date: string;
  typeCode: string;
  documentId: string | null;
  exchangeDifference: boolean;
  reference: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
};

export type OutstandingLine = {
  id: string;
  typeCode: string;
  onAccount: boolean;
  number: string;
  date: string;
  dueDate: string | null;
  amount: number;
};

const money = (value: number) => formatMoney(value.toFixed(2));
const sortable = (value: number) => String(value + 1e9).padStart(16, "0");
const sum = (values: number[]) => values.reduce((total, value) => total + Math.round(value * 100), 0) / 100;

/**
 * What an account enquiry shows under its choices, laid out like the aged reports: a row of totals, then a grid with search,
 * sorting, paging and an Excel export. Either every posting with a running balance, or only what is outstanding.
 */
export default function AccountEnquiryResult({
  customer,
  mode,
  lines,
  outstanding,
  opening,
  closing,
  from,
  total,
}: {
  customer: boolean;
  mode: "postings" | "outstanding";
  lines: EnquiryLine[];
  outstanding: OutstandingLine[];
  opening: number;
  closing: number;
  from: string;
  /** How many postings the range holds, which is more than `lines` when the range is too long to read at once. */
  total: number;
}) {
  const region = useRegion();
  const date = (value: string | null) => formatDate(value, region);
  const form = customer ? "customer-account" : "supplier-account";
  const complete = total <= lines.length;

  if (mode === "outstanding") {
    return (
      <>
        <dl className={agedStyles.summary} aria-label="Totals">
          <div className={agedStyles.total}>
            <dt>Total outstanding</dt>
            <dd data-testid="party-outstanding">{money(sum(outstanding.map((line) => line.amount)))}</dd>
          </div>
        </dl>
        <DataGrid
          form={`${form}-outstanding`}
          rows={outstanding}
          searchPlaceholder="Search documents"
          searchText={(row) => `${row.typeCode} ${row.number}`}
          emptyLabel="Nothing is outstanding on this account."
          initialSort={{ key: "due", direction: "asc" }}
          columns={[
            {
              key: "document",
              label: "Document",
              sortValue: (row) => `${row.typeCode} ${row.number}`,
              render: (row) =>
                row.onAccount ? (
                  `${row.typeCode} ${row.number} (not applied)`
                ) : (
                  <Link href={`/transactions/${encodeURIComponent(row.typeCode)}?open=${row.id}`}>
                    {row.typeCode} {row.number}
                  </Link>
                ),
              exportValue: (row) => `${row.typeCode} ${row.number}`,
            },
            { key: "date", label: "Date", sortValue: (row) => row.date, render: (row) => date(row.date), exportValue: (row) => row.date },
            { key: "due", label: "Due", sortValue: (row) => row.dueDate ?? "", render: (row) => date(row.dueDate), exportValue: (row) => row.dueDate ?? "" },
            {
              key: "amount",
              label: "Outstanding",
              mono: true,
              align: "right",
              sortValue: (row) => sortable(row.amount),
              render: (row) => money(row.amount),
              exportValue: (row) => row.amount,
            },
          ]}
          footer={(shown) => (
            <tr>
              <td colSpan={3}>{shown.length === outstanding.length ? "Total" : `Total of ${shown.length} shown`}</td>
              <td className={`${styles.mono} ${styles.numeric}`}>{money(sum(shown.map((row) => row.amount)))}</td>
            </tr>
          )}
        />
      </>
    );
  }

  return (
    <>
      <dl className={agedStyles.summary} aria-label="Totals">
        {from ? (
          <div>
            <dt>Balance brought forward</dt>
            <dd>{money(opening)}</dd>
          </div>
        ) : null}
        {complete ? (
          <>
            <div>
              <dt>Debits</dt>
              <dd>{money(sum(lines.map((line) => line.debit)))}</dd>
            </div>
            <div>
              <dt>Credits</dt>
              <dd>{money(sum(lines.map((line) => line.credit)))}</dd>
            </div>
          </>
        ) : null}
        <div className={agedStyles.total}>
          <dt>Closing balance</dt>
          <dd data-testid="party-closing">{money(closing)}</dd>
        </div>
      </dl>
      {total > lines.length ? (
        <p className={styles.panelMeta}>
          Showing the first {lines.length} of {total} postings, so the debit and credit totals are left out. The closing balance is for the whole range. Narrow the dates to see the rest.
        </p>
      ) : null}
      <DataGrid
        form={form}
        rows={lines}
        searchPlaceholder="Search postings"
        searchText={(row) => `${row.number ?? ""} ${row.typeCode} ${row.reference} ${row.description}`}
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
            render: (row) => date(row.date),
            exportValue: (row) => row.date,
          },
          {
            key: "document",
            label: "Document",
            sortValue: (row) => row.typeCode,
            render: (row) =>
              row.typeCode && row.documentId ? (
                <Link href={`/transactions/${encodeURIComponent(row.typeCode)}?open=${row.documentId}`}>{row.typeCode}</Link>
              ) : row.exchangeDifference ? (
                "Exchange difference"
              ) : (
                ""
              ),
            exportValue: (row) => row.typeCode,
          },
          { key: "reference", label: "Reference", mono: true, sortValue: (row) => row.reference, render: (row) => row.reference },
          { key: "description", label: "Description", sortValue: (row) => row.description, render: (row) => row.description },
          {
            key: "debit",
            label: "Debit",
            mono: true,
            align: "right",
            sortValue: (row) => sortable(row.debit),
            render: (row) => (row.debit ? money(row.debit) : ""),
            exportValue: (row) => row.debit,
          },
          {
            key: "credit",
            label: "Credit",
            mono: true,
            align: "right",
            sortValue: (row) => sortable(row.credit),
            render: (row) => (row.credit ? money(row.credit) : ""),
            exportValue: (row) => row.credit,
          },
          {
            key: "balance",
            label: "Balance",
            mono: true,
            align: "right",
            sortValue: (row) => sortable(row.balance),
            render: (row) => money(row.balance),
            exportValue: (row) => row.balance,
          },
        ]}
        footer={(shown) => (
          <tr>
            <td colSpan={5}>{complete && shown.length === lines.length ? "Total" : `Total of ${shown.length} shown`}</td>
            <td className={`${styles.mono} ${styles.numeric}`}>{money(sum(shown.map((row) => row.debit)))}</td>
            <td className={`${styles.mono} ${styles.numeric}`}>{money(sum(shown.map((row) => row.credit)))}</td>
            <td />
          </tr>
        )}
      />
    </>
  );
}
