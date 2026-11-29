"use client";

import { useState } from "react";
import FormModal from "@/components/FormModal";
import GridPager from "@/components/GridPager";
import { useGridLines } from "@/components/GridLines";
import JournalLineEditor, { type JournalLineDraft } from "@/components/JournalLineEditor";
import { QuietInput } from "@/components/QuietField";
import { useGridPageSize } from "@/components/useGridPageSize";
import { SPLIT_MIN } from "@/components/document/shared";
import { useSplitLayout } from "@/components/document/useSplitLayout";
import { deleteJournal, postOpeningJournal, saveJournal } from "@/lib/ledger-actions";
import { gridPageSlice, pageIndexForSize, type GridPageSize } from "@/lib/grid-page";
import { cents, EMPTY_LINE, fromCents, journalTotals, type ManualDraft } from "@/lib/ledger";
import type { LedgerChoice, Named } from "@/lib/ledger-data";
import { formatInteger } from "@/lib/numbers";
import { formatMoney } from "@/lib/documents";
import { clickOpensRow } from "@/lib/row-click";
import styles from "@/components/OpsPage.module.css";
import documentStyles from "@/components/Document.module.css";

/**
 * A manual journal in the document shell: the header on the left, the lines on the right, the totals and the difference in the
 * status row, and the buttons along the bottom. The opening balance journal is the same form with its date fixed by go-live.
 */
export default function JournalForm({
  initial,
  glCodes,
  departments,
  costCentres,
  opening = false,
  openingDate = "",
  onClose,
  onDone,
}: {
  initial: ManualDraft;
  glCodes: LedgerChoice[];
  departments: Named[];
  costCentres: Named[];
  opening?: boolean;
  openingDate?: string;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [draft, setDraft] = useState<ManualDraft>(initial);
  const [message, setMessage] = useState<{ tone: "alert" | "notice"; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const { splitRef, headerWidth, sideBySide, splitStyle, splitMax, dragSplit, nudgeSplit } = useSplitLayout();
  const totals = journalTotals(draft.lines);
  const balanced = totals.difference === 0;

  const [linePageSize, setLinePageSize] = useGridPageSize("ledger/journal/lines", "all");
  const lineGridLines = useGridLines("ledger/journal/lines");
  const [linePageIndex, setLinePageIndex] = useState(0);
  const [lineDraft, setLineDraft] = useState<JournalLineDraft | null>(null);
  const [lineMessage, setLineMessage] = useState<string | null>(null);
  const linePage = gridPageSlice(draft.lines, linePageIndex, linePageSize);
  const codeOf = (id: string) => glCodes.find((code) => code.id === id)?.code ?? "";
  const departmentOf = (id: string) => departments.find((entry) => entry.id === id)?.code ?? "";
  const costCentreOf = (id: string) => costCentres.find((entry) => entry.id === id)?.code ?? "";

  function changeLinePageSize(next: GridPageSize) {
    setLinePageIndex(pageIndexForSize(linePage.page, linePageSize, draft.lines.length, next));
    setLinePageSize(next);
  }

  function openLine(index: number | null) {
    setLineMessage(null);
    setLineDraft(index === null ? { ...EMPTY_LINE, lineNumber: 0 } : { ...draft.lines[index], lineNumber: index + 1 });
  }

  /** Puts the line in the journal. A line is a GL code and either a debit or a credit. */
  function saveLine() {
    if (!lineDraft) return;
    if (!lineDraft.glCodeId) return setLineMessage("Choose a GL code.");
    if ((cents(lineDraft.debit) > 0) === (cents(lineDraft.credit) > 0)) return setLineMessage("Enter either a debit or a credit.");
    const { lineNumber, ...line } = lineDraft;
    const next = {
      ...line,
      debit: cents(line.debit) ? formatMoney(line.debit) : "",
      credit: cents(line.credit) ? formatMoney(line.credit) : "",
      description: line.description.trim(),
    };
    const lines = lineNumber ? draft.lines.map((item, at) => (at === lineNumber - 1 ? next : item)) : [...draft.lines, next];
    setDraft({ ...draft, lines });
    if (!lineNumber && linePageSize !== "all") setLinePageIndex(Math.max(0, Math.ceil(lines.length / linePageSize) - 1));
    setLineDraft(null);
  }

  async function run(work: () => ReturnType<typeof saveJournal>) {
    setPending(true);
    setMessage(null);
    const result = await work();
    setPending(false);
    if (result.ok) {
      onDone(result.message ?? "Saved.");
      return;
    }
    // A draft that was saved but not posted keeps its id, so the next save replaces it instead of making another.
    if (result.id) setDraft((current) => ({ ...current, id: result.id ?? current.id }));
    setMessage({ tone: "alert", text: result.error });
  }

  async function remove() {
    if (!draft.id) return;
    setPending(true);
    const result = await deleteJournal(draft.id);
    setPending(false);
    if (result.ok) onDone(result.message ?? "Deleted.");
    else setMessage({ tone: "alert", text: result.error });
  }

  const title = opening ? "opening balance journal" : "journal";
  return (
    <FormModal title={draft.id ? `Edit ${title}` : `Add ${title}`} onClose={onClose} fillPage>
      <div className={styles.modalForm}>
        <form
          id="manual-journal"
          className={styles.documentFields}
          autoComplete="off"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void run(() => (opening ? postOpeningJournal(draft) : saveJournal(draft, false)));
          }}
        >
          <div className={styles.statusRow}>
            {message ? (
              <p className={message.tone === "alert" ? styles.alert : styles.notice} role={message.tone === "alert" ? "alert" : "status"} title={message.text}>
                {message.text}
              </p>
            ) : (
              <span />
            )}
            <p className={styles.panelMeta} aria-live="polite" data-testid="journal-totals">
              Debit {formatMoney(fromCents(totals.debit))}, credit {formatMoney(fromCents(totals.credit))},{" "}
              <strong data-balanced={balanced}>{balanced ? "balanced" : `out by ${formatMoney(fromCents(Math.abs(totals.difference)))}`}</strong>
            </p>
          </div>
          <div className={`${styles.invoiceSplit} ${sideBySide ? "" : styles.invoiceStacked}`} ref={splitRef} style={splitStyle}>
            <div className={styles.headerPane}>
              <div className={styles.partyFields}>
                <label className={styles.field}>
                  Date
                  {opening ? (
                    <QuietInput value={openingDate} readOnly />
                  ) : (
                    <input type="date" name="journal_date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} />
                  )}
                  {opening ? <small>The day before go-live.</small> : null}
                </label>
                <label className={`${styles.field} ${styles.wide}`}>
                  Description
                  <QuietInput name="journal_description" maxLength={200} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
                </label>
                {opening ? (
                  <p className={`${styles.panelMeta} ${styles.wide}`}>
                    Enter the balances brought forward. Opening debtors and creditors are entered as ordinary documents dated before go-live, so this
                    journal cannot use the debtors or creditors control accounts. It is posted once.
                  </p>
                ) : null}
              </div>
            </div>
            <button
              className={styles.splitHandle}
              type="button"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize header and lines"
              aria-valuemin={SPLIT_MIN}
              aria-valuemax={splitMax}
              aria-valuenow={headerWidth ?? Math.round(splitMax / 2)}
              tabIndex={sideBySide ? 0 : -1}
              onPointerDown={dragSplit}
              onKeyDown={nudgeSplit}
            />
            <div className={styles.linesPane}>
              <div className={styles.gridToolbar}>
                <span className={styles.paneLabel}>Lines ({draft.lines.length})</span>
                <button className={styles.primary} type="button" onClick={() => openLine(null)}>
                  Add line
                </button>
              </div>
              <div className={documentStyles.lineScroll}>
                <table className={styles.lineTable} data-lines={lineGridLines.lines}>
                  <thead>
                    <tr>
                      <th>Line</th>
                      <th>GL</th>
                      <th>Description</th>
                      <th>Department</th>
                      <th>Cost centre</th>
                      <th className={styles.num}>Debit</th>
                      <th className={styles.num}>Credit</th>
                      <th className={styles.actions}>&nbsp;</th>
                    </tr>
                  </thead>
                  <tbody>
                    {draft.lines.length === 0 ? (
                      <tr>
                        <td colSpan={8}>No lines yet.</td>
                      </tr>
                    ) : (
                      linePage.rows.map((line) => {
                        const index = draft.lines.indexOf(line);
                        return (
                          <tr
                            key={index}
                            className={documentStyles.lineClick}
                            onClick={(event) => {
                              if (clickOpensRow(event.target)) openLine(index);
                            }}
                          >
                            <td className={styles.mono}>{index + 1}</td>
                            <td className={styles.mono}>{codeOf(line.glCodeId)}</td>
                            <td>{line.description}</td>
                            <td className={styles.mono}>{departmentOf(line.departmentId)}</td>
                            <td className={styles.mono}>{costCentreOf(line.costCentreId)}</td>
                            <td className={`${styles.mono} ${styles.num}`}>{cents(line.debit) ? formatMoney(line.debit) : ""}</td>
                            <td className={`${styles.mono} ${styles.num}`}>{cents(line.credit) ? formatMoney(line.credit) : ""}</td>
                            <td className={styles.actions}>
                              <button className={styles.quiet} type="button" onClick={() => openLine(index)}>
                                Edit
                              </button>
                              <button
                                className={styles.quiet}
                                type="button"
                                data-destructive="true"
                                onClick={() => setDraft({ ...draft, lines: draft.lines.filter((_, at) => at !== index) })}
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th colSpan={5}>Total</th>
                      <td className={`${styles.mono} ${styles.num}`}>{formatMoney(fromCents(totals.debit))}</td>
                      <td className={`${styles.mono} ${styles.num}`}>{formatMoney(fromCents(totals.credit))}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
              <GridPager
                className={documentStyles.linePager}
                start={lineGridLines.button}
                page={linePage.page}
                pageCount={linePage.pageCount}
                pageSize={linePageSize}
                onPage={setLinePageIndex}
                onPageSize={changeLinePageSize}
                summary={
                  draft.lines.length === 0
                    ? "No lines"
                    : `Showing ${formatInteger(linePage.from)} to ${formatInteger(linePage.to)} of ${formatInteger(draft.lines.length)}`
                }
              />
            </div>
          </div>
        </form>
        {lineDraft ? (
          <JournalLineEditor
            draft={lineDraft}
            glCodes={glCodes}
            departments={departments}
            costCentres={costCentres}
            message={lineMessage}
            onChange={setLineDraft}
            onSave={saveLine}
            onCancel={() => setLineDraft(null)}
          />
        ) : null}
        <div className={styles.modalActions}>
          <div className={documentStyles.actionCluster}>
            {draft.id && !opening ? (
              <button className={styles.danger} type="button" disabled={pending} onClick={() => void remove()}>
                Delete
              </button>
            ) : null}
          </div>
          <div className={documentStyles.actionCluster}>
            <button className={styles.quiet} type="button" onClick={onClose}>
              Cancel
            </button>
            {opening ? (
              <button className={styles.primary} type="submit" form="manual-journal" disabled={pending || !balanced}>
                {pending ? "Posting…" : "Post opening balances"}
              </button>
            ) : (
              <>
                <button className={styles.quiet} type="submit" form="manual-journal" disabled={pending}>
                  {pending ? "Saving…" : "Save"}
                </button>
                <button className={styles.primary} type="button" disabled={pending || !balanced} onClick={() => void run(() => saveJournal(draft, true))}>
                  Save and post
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </FormModal>
  );
}
