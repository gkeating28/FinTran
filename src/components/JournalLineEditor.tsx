"use client";

import FormModal from "@/components/FormModal";
import { QuietInput } from "@/components/QuietField";
import { formatMoney, parseMoney } from "@/lib/documents";
import type { ManualLine } from "@/lib/ledger";
import type { LedgerChoice, Named } from "@/lib/ledger-data";
import styles from "@/components/OpsPage.module.css";

/** A journal line being added (line number 0) or edited in the dialog. */
export type JournalLineDraft = ManualLine & { lineNumber: number };

function codeLabel(row: { code: string; description: string }) {
  return row.description ? `${row.code} — ${row.description}` : row.code;
}

/**
 * One line of a manual journal, in a dialog over the journal like the line of a document. The grid under the journal only lists
 * lines, and a line is added, changed or removed here. A line is a debit or a credit, so typing one amount clears the other.
 */
export default function JournalLineEditor({
  draft,
  glCodes,
  departments,
  costCentres,
  message,
  onChange,
  onSave,
  onCancel,
}: {
  draft: JournalLineDraft;
  glCodes: LedgerChoice[];
  departments: Named[];
  costCentres: Named[];
  message: string | null;
  onChange: (line: JournalLineDraft) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const title = draft.lineNumber ? `Edit line ${draft.lineNumber}` : "Add line";
  function amount(side: "debit" | "credit", text: string) {
    onChange({ ...draft, [side]: text, ...(text ? { [side === "debit" ? "credit" : "debit"]: "" } : {}) });
  }
  function tidy(side: "debit" | "credit", text: string) {
    if (parseMoney(text)) onChange({ ...draft, [side]: formatMoney(text) });
  }

  return (
    <FormModal title={title} onClose={onCancel} className={styles.lineDialog}>
      <form
        className={`${styles.modalForm} ${styles.partyForm}`}
        autoComplete="off"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSave();
        }}
      >
        {message ? (
          <p className={styles.alert} role="alert">
            {message}
          </p>
        ) : null}
        <label className={styles.field}>
          GL code
          <select autoComplete="off" value={draft.glCodeId} onChange={(event) => onChange({ ...draft, glCodeId: event.target.value })}>
            <option value="">Choose a GL code</option>
            {glCodes.map((code) => (
              <option key={code.id} value={code.id}>
                {codeLabel(code)}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          Description
          <QuietInput value={draft.description} maxLength={200} spellCheck onChange={(event) => onChange({ ...draft, description: event.target.value })} />
        </label>
        <label className={styles.field}>
          Debit
          <QuietInput className={styles.mono} inputMode="decimal" value={draft.debit} onChange={(event) => amount("debit", event.target.value)} onBlur={(event) => tidy("debit", event.target.value)} />
        </label>
        <label className={styles.field}>
          Credit
          <QuietInput className={styles.mono} inputMode="decimal" value={draft.credit} onChange={(event) => amount("credit", event.target.value)} onBlur={(event) => tidy("credit", event.target.value)} />
        </label>
        <label className={styles.field}>
          Department code
          <select autoComplete="off" value={draft.departmentId} onChange={(event) => onChange({ ...draft, departmentId: event.target.value })}>
            <option value="">No department</option>
            {departments.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {codeLabel(entry)}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          Cost centre code
          <select autoComplete="off" value={draft.costCentreId} onChange={(event) => onChange({ ...draft, costCentreId: event.target.value })}>
            <option value="">No cost centre</option>
            {costCentres.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {codeLabel(entry)}
              </option>
            ))}
          </select>
        </label>
        <div className={styles.modalActions}>
          <button className={styles.quiet} type="button" onClick={onCancel}>
            Cancel
          </button>
          <button className={styles.primary} type="submit">
            Save line
          </button>
        </div>
      </form>
    </FormModal>
  );
}
