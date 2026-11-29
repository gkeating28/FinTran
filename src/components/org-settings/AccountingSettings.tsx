import OptionLookup from "@/components/OptionLookup";
import { QuietInput } from "@/components/QuietField";
import LedgerPanel from "@/components/org-settings/LedgerPanel";
import tab from "@/components/org-settings/SettingsTab.module.css";
import styles from "@/components/OpsPage.module.css";
import recordStyles from "@/components/RecordForm.module.css";
import { exact } from "@/components/recordForm";
import { mockAccessPoint } from "@/lib/access-point/adapter";
import { ACCOUNTING_ACCOUNTS, type AccountingSettings as AccountingSettingsRow } from "@/lib/journal";
import type { GlChoice } from "@/lib/journal-data";
import { getAccountingSettings } from "@/lib/journal-data";
import { getLedgerSettings, type LedgerSettings } from "@/lib/ledger-data";
import { saveAccountingSettings } from "@/lib/journal-actions";
import { lookupParticipant, registerParticipant, testAccessPoint } from "@/lib/settings-actions";
import { createClient } from "@/lib/supabase/server";

type AccessPointRow = { provider_code?: string; environment?: string; status?: string; participant_registered?: boolean; config?: { accountId?: string; baseUrl?: string } };

/**
 * The accounting and Peppol settings of an organisation, on one page: the accounts the ledger uses, how the ledger runs,
 * and the Access Point connection. It is the Accounting and Peppol tab of the organisation edit, and the Save of the edit
 * saves all of it.
 */
export default async function AccountingSettings({
  organisationId,
  status,
  failed,
  role,
  isCurrent,
}: {
  organisationId: string;
  organisationName?: string;
  status: string | null;
  failed: boolean;
  role: string;
  isCurrent: boolean;
}) {
  const supabase = await createClient();
  const [{ settings, glCodes, error }, ledger, accessPoint] = await Promise.all([
    getAccountingSettings(organisationId),
    getLedgerSettings(organisationId),
    supabase.from("access_point_settings").select("provider_code, environment, status, participant_registered, config").eq("organisation_id", organisationId).maybeSingle(),
  ]);
  const message = failed ? status : (error ?? ledger.error ?? status);
  const bad = failed || Boolean(error ?? ledger.error);
  return (
    <AccountingView
      organisationId={organisationId}
      settings={settings}
      glCodes={glCodes}
      ledger={ledger.settings}
      accessPoint={(accessPoint.data ?? {}) as AccessPointRow}
      message={message}
      bad={bad}
      role={role}
      isCurrent={isCurrent}
    />
  );
}

/** The accounts down the left and the rest down the right. */
const LEFT = ["receivables", "payables", "vatSales", "vatPurchases"] as const;
const RIGHT = ["exchange", "rounding", "suspense"] as const;

export function AccountingView({
  organisationId,
  settings,
  glCodes,
  ledger,
  accessPoint,
  message,
  bad,
  role,
  isCurrent,
}: {
  organisationId: string;
  settings: AccountingSettingsRow;
  glCodes: GlChoice[];
  ledger: LedgerSettings | null;
  accessPoint: AccessPointRow;
  message: string | null;
  bad: boolean;
  role: string;
  isCurrent: boolean;
}) {
  const accountField = mockAccessPoint().fields().find((field) => field.name === "accountId");
  const connection = accessPoint.status === "verified" ? "Verified" : accessPoint.status === "suspended" ? "Suspended" : accessPoint.status === "configured" ? "Configured" : "Not configured";

  function account(key: (typeof ACCOUNTING_ACCOUNTS)[number]["key"]) {
    const item = ACCOUNTING_ACCOUNTS.find((entry) => entry.key === key);
    if (!item) return null;
    const options = glCodes
      .filter((code) => code.accountType === item.accountType && (code.systemRole === null || code.systemRole === item.role))
      .map((code) => ({ value: code.id, label: `${code.code} — ${code.description}` }));
    return (
      <label key={item.key} className={recordStyles.cell}>
        {item.label}
        <OptionLookup name={item.column} label={item.label} noneLabel={null} options={options} defaultValue={settings[item.key]} emptyText="No GL code matches." />
        <small className={tab.help}>{item.help}</small>
      </label>
    );
  }

  return (
    <div className={tab.tab}>
      {message ? (
        <div className={styles.statusRow}>
          <p className={bad ? styles.alert : styles.notice} role={bad ? "alert" : "status"} title={message}>
            {message}
          </p>
        </div>
      ) : null}
      <form id="accounting-settings" action={saveAccountingSettings} autoComplete="off">
        {/* The default button of the form, so Enter saves. The first submit button in the form is otherwise Test connection. */}
        <button type="submit" className={tab.defaultSubmit} tabIndex={-1} aria-hidden="true" />
        <input type="hidden" name="organisation_id" value={organisationId} />
        <input type="hidden" name="ap_present" value="1" />
        <section className={tab.block}>
          <p className={`${recordStyles.sectionHeading} ${tab.head}`}>Accounts</p>
          <div className={tab.sides}>
            <div className={tab.side}>{LEFT.map((key) => account(key))}</div>
            <div className={tab.side}>
              {RIGHT.map((key) => account(key))}
              <label className={`${recordStyles.cell} ${tab.short}`} style={exact("11rem")}>
                Export start date
                <QuietInput type="date" name="start_date" defaultValue={settings.startDate} />
                <small className={tab.help}>Nothing dated before this is exported. Leave it blank to export all history.</small>
              </label>
            </div>
          </div>
        </section>
        {ledger ? <LedgerPanel organisationId={organisationId} settings={ledger} role={role} isCurrent={isCurrent} /> : null}
        <section className={tab.block}>
          <p className={`${recordStyles.sectionHeading} ${tab.head}`}>Peppol Access Point</p>
          <div className={tab.sides}>
            <div className={tab.side}>
              <div className={recordStyles.pair}>
                <label className={recordStyles.cell}>
                  Provider
                  <select name="provider" defaultValue={accessPoint.provider_code ?? "mock"}>
                    <option value="mock">Mock</option>
                  </select>
                </label>
                <label className={recordStyles.cell}>
                  Environment
                  <select name="environment" defaultValue={accessPoint.environment ?? "sandbox"}>
                    <option value="sandbox">Sandbox</option>
                    <option value="production">Production</option>
                  </select>
                </label>
              </div>
              <label className={recordStyles.cell}>
                {accountField?.label ?? "Account ID"}
                <QuietInput name="accountId" defaultValue={accessPoint.config?.accountId ?? ""} />
              </label>
              <label className={recordStyles.cell}>
                Base URL
                <QuietInput name="baseUrl" defaultValue={accessPoint.config?.baseUrl ?? ""} />
              </label>
            </div>
            <div className={tab.side}>
              <label className={recordStyles.cell}>
                API key
                <QuietInput name="apiKey" type="password" />
                <small className={tab.help}>Write-only. Leave it blank to keep the key that is saved.</small>
              </label>
              <label className={recordStyles.cell}>
                Webhook secret
                <QuietInput name="webhookSecret" type="password" />
                <small className={tab.help}>Write-only. Leave it blank to keep the secret that is saved.</small>
              </label>
              <label className={tab.tick}>
                <input type="checkbox" name="forceFailure" />
                Force a failed test
                <small>Makes Test connection fail, to see what a failed test shows.</small>
              </label>
            </div>
          </div>
          <div className={tab.actions}>
            <p className={`${tab.help} ${tab.actionStart}`}>
              {connection}
              {accessPoint.participant_registered ? " · Peppol ID registered" : ""}
            </p>
            <button className={styles.quiet} type="submit" formAction={testAccessPoint}>
              Test connection
            </button>
          </div>
        </section>
      </form>
      <form className={tab.block} action={lookupParticipant} autoComplete="off">
        <input type="hidden" name="organisation_id" value={organisationId} />
        <p className={`${recordStyles.sectionHeading} ${tab.head}`}>Peppol participant · {accessPoint.participant_registered ? "Registered" : "Not registered"}</p>
        <div className={tab.sides}>
          <div className={tab.side}>
            <div className={recordStyles.pair}>
              <label className={recordStyles.cell}>
                Scheme
                <QuietInput name="scheme" defaultValue="9935" className={styles.mono} />
              </label>
              <label className={recordStyles.cell}>
                Participant
                <QuietInput name="participant" className={styles.mono} />
              </label>
            </div>
          </div>
          <div className={tab.side}>
            <p className={tab.help}>Look a participant up on the Peppol network. Register Peppol ID needs a verified connection.</p>
          </div>
        </div>
        <div className={tab.actions}>
          <button className={styles.quiet} type="submit">
            Look up participant
          </button>
          <button className={styles.quiet} type="submit" formAction={registerParticipant} disabled={accessPoint.status !== "verified"}>
            Register Peppol ID
          </button>
        </div>
      </form>
    </div>
  );
}
