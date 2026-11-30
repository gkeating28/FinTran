# Qula Plus technical description

Qula Plus keeps financial setup and documents separate for each organisation. A tenant owns one or more organisations. A person signs in once and is granted access to particular organisations as an owner, an admin, or a member.

Purchases and sales share one document store and one entry form. The transaction type decides the direction. Posted sales invoices and credit notes can be stored as Peppol BIS Billing 3.0 UBL. A received UBL file can be imported as a Purchases draft. Orders stay in Qula Plus and are not exported as EN 16931 invoices.

## Naming

The product name on screens, page titles, print, and messages is Qula Plus. These internal identifiers keep the previous name so existing sessions, files, and database behaviour do not change:

| Identifier | Why it stays |
| --- | --- |
| Repository and npm package `fintran` | The GitHub repository and package name |
| Cookie `fintran-organisation` | Existing browsers already store the open organisation under this name |
| `sessionStorage` key `fintran.ask-qula.{organisationId}` | Existing Ask Qula conversations |
| `localStorage` keys `fintran.form.*`, `fintran.transactionSplitWidth`, `fintran.spelling.ignored` | Saved grid sizes, split position, and ignored spellings |
| Postgres settings `fintran.status_change`, `fintran.home_currency`, `fintran.deleting_organisation` | Triggers already read these names |
| Readiness rule ids `FINTRAN-BT-1`, `FINTRAN-CREDIT`, `FINTRAN-ADDRESS-REVIEW` | Stored and displayed rule identifiers |
| Supabase project and the SQL test addresses `@fintran.test` | The hosted project and the test fixtures |
| Environment variable names | They are deployment configuration, not labels |

Supabase Auth email templates are edited in the Supabase project, not in this repository. They need the same product name there.

Domain rules in more detail, including EN 16931 business-term mapping, are in [CORE.md](CORE.md). This document is the application map: how the screen is built, which functions the app calls, and how the database is shaped.

## Runtime

| Piece | Role |
| --- | --- |
| Next.js 16 App Router | Pages, server actions, and route handlers. The session gate is `src/proxy.ts`, which calls `src/lib/supabase/proxy.ts`. |
| React 19 | Client forms, the title bar, and Ask Qula. |
| TypeScript | Application code. `src/lib/database.types.ts` is the generator's output for the live project, and `npm run db:types` fails when it stops matching the tables and columns in `supabase/migrations`. |
| CSS modules | All screen styling, on the design tokens in `src/app/globals.css`. There is no Tailwind and no component library. |
| Supabase Auth | Email sign-in. The browser session is stored in cookies through `@supabase/ssr`. |
| Postgres | All business rules: codes, totals, numbering, posting, and e-document status. |
| Supabase Storage | Private bucket `organisation-logos`. |
| Supabase Vault | HMAC key `einvoice_hmac_k1` for stored e-document envelopes. The matching value in the app host is `EINVOICE_HMAC_KEY` with `EINVOICE_HMAC_KEY_ID=k1`. |

The app talks to Postgres as the signed-in user. It does not use a service-role key. Row level security and security-definer functions enforce access.

The open organisation is the cookie `fintran-organisation`. If that id is not one of the user's memberships, the app opens the first membership.

Public paths are `/login`, `/signup`, and `/auth`. Every other path redirects to `/login` when there is no session.

## UI principles

The shell is a navy sidebar, a navy title bar, and a light work area. Soft grey page, white panels, 8px corners, one blue accent.

Every colour, corner, text size, space, and shadow comes from the tokens at the top of `src/app/globals.css` (`--color-*`, `--chrome-*`, `--radius*`, `--text-*`, `--space-*`, `--shadow-*`, `--control-height`, `--row-height`). Change a value there and the whole app follows. Use the tokens for anything new instead of a hex colour or a pixel radius. A few one-off tints are still literal values (the review badge, the loading skeleton, the lookup field well), and `PrintForm.module.css` keeps its own paper colours on purpose because a printed page does not follow the app theme. Muted text must stay at least 4.5:1 on white.

| Token group | Notes |
| --- | --- |
| Surfaces | `--color-page`, `--color-surface`, `--color-surface-muted`, `--color-hover`, `--color-neutral-soft` |
| Lines | `--color-border`, `--color-border-soft`, `--color-border-strong` (hover) |
| Text | `--color-text`, `--color-text-2`, `--color-muted` |
| Accent and status | `--color-accent` (+ hover and soft), `--color-ok`, `--color-warn`, `--color-danger` (+ soft and border), and `--color-on-dark` for text on a filled accent, status or navy surface |
| Navy chrome | `--chrome-bg` for the sidebar and title bar, with `--chrome-text`, `--chrome-muted`, `--chrome-line`, `--chrome-hover`, `--chrome-focus` |
| Shape | `--radius-sm` 4px, `--radius` 8px (controls), `--radius-lg` 12px (panels, dialogs) |
| Type | 12, 13, 14 (base), 16, 20, 24px as `--text-xs` to `--text-2xl`. Nothing in the screens is smaller than 12px. Display figures (28 to 40px) and the printed forms are outside the scale |
| Controls | `--control-height` 36px, `--row-height` 44px |

Fonts: Public Sans for body, fields, and buttons. Plus Jakarta Sans for page and dialog titles. IBM Plex Mono (500 and 600) for codes, references and amounts, with 600 for emphasised figures such as totals. A weight that is not loaded is faked by the browser, so load a face before asking for its weight.

There is one layer of tokens. Components read the `--color-*`, `--radius*` and `--text-*` names directly, and no stylesheet carries a fallback colour. A field that cannot be typed in (a locked code, a figure worked out by the app, a plain read-only input) takes the muted look from the shared `.field` rules, so a form does not need to add a class. A status in a grid or list is a soft tint with a border (`statusTag`). Solid status colours are for the Readiness button, which asks for action.

### Styling files

CSS Modules cannot refer to a class in another file, so rules that name each other must live together.

| File | Holds |
| --- | --- |
| `src/app/globals.css` | Tokens, the document base, `.sr-only`, the default focus ring |
| `src/components/OpsPage.module.css` | Core: page frame, panels, tables, dialogs, forms, fields, buttons, messages, the transaction shell. Starts with a table of contents. |
| `Pager`, `Dashboard`, `Lookup`, `Document`, `Skeleton`, `Logo`, `Confirm` `.module.css` | Self-contained pieces. `Document` is shared by the transaction screens and the e-invoice import. |
| `AppSidebar`, `AppTitleBar`, `ChromeControl`, `AskQula`, `auth`, `PrintForm` `.module.css` | One component each |

Icons are in `src/components/icons.tsx` on one base component. Do not draw an inline `<svg>` in a screen.

Deleting a row asks first through `ConfirmSubmitButton` in `src/components/ConfirmDialog.tsx`. Do not use `window.confirm`.

The keyboard focus ring is the accent colour on light surfaces and white on navy. On a field it is an accent border with a soft ring.

### Navy chrome

Buttons on the navy title bar, and the organisation selector in the sidebar, use `src/components/ChromeControl.module.css`. Dialogs have a light header with a quiet close button.

- Stroke: `1px solid rgba(255, 255, 255, 0.42)`.
- Corner: `--radius` (8px).
- Fill: transparent, so the navy shows through. A second fill inside the stroke makes the edge look grainy.
- Hover: stroke `rgba(255, 255, 255, 0.7)`, fill `rgba(255, 255, 255, 0.06)`.
- Keyboard focus: 2px white outline, 2px outside the control.
- Back is 64 by 40px. Ask Qula is 42 by 42px. Widths are whole pixels so the stroke sits on the pixel grid.
- Ask Qula is the rightmost title-bar control. Its chat slides in from the right, under the title bar. It does not float over the page footer.

### Transaction entry

Every sales and purchase entry screen is the document screen. Do not invent a second layout.

`src/components/DocumentManager.tsx` is the list: filters, the grid, and opening a row. The open document is `src/components/document/DocumentForm.tsx`, a shell that reads everything from one hook and hands it to the panels. No file here is over about 600 lines.

| File | What it holds |
| --- | --- |
| `document/useDocumentForm.ts` | The fields, lines, totals, which buttons show and the handlers. Returns one object, `DocumentFormState`, that every panel takes as `form` |
| `document/useSplitLayout.ts` | The draggable split between header and lines, and its stored width |
| `document/HeaderPane.tsx`, `TotalsSummary.tsx` | The Document, Notes and Payment terms tabs, the Receipts, Payments or Applied tab of a posted document, and the totals under them. The e-invoice panel is `EInvoicePanel.tsx` |
| `document/LinesPane.tsx`, `LineEditor.tsx` | The line grid with its pager, and the line dialog |
| `document/InvoiceActions.tsx` | Invoice and credit note actions: Void, Credit notes, Save and post, Post, Save |
| `document/OrderActions.tsx` | Order and requisition actions: create from an order, Activate, Close, Cancel, Reopen |
| `document/LinkedDocuments.tsx` | Bring in from orders, and the documents a document came from or led to |
| `document/Readiness.tsx`, `OrderStatusButton.tsx`, `FlexField.tsx`, `shared.ts` | Shared pieces: the readiness control, the status button, the flex fields, and constants such as `DOCUMENT_FORM` |

A new field or button goes in the panel it belongs to. A new value the panels share goes in `useDocumentForm` and is added to its return.

1. One status row, 42px, one message. A problem replaces that message.
2. Tabs: Document, Notes, Payment terms. A posted invoice or credit note has one more, Receipts, Payments or Applied, which only lists what settled it.
3. Header fields and totals on the left. Line grid on the right.
4. A line opens in the existing line dialog.
5. Footer: the destructive action on the left, Cancel and Save on the right.
6. The form fills `[data-app-page]` through `FormModal` with `fillPage`. The title moves into the title bar. Back closes the form.
7. Use the classes in `src/components/OpsPage.module.css`: `statusRow`, `headerTabs`, `headerFields`, `invoiceSplit`, `amountBox`, `lineTable`, `lineDialog`, `field`, `quiet`, `primary`, `danger`, `modalActions`. Copy an existing control before adding CSS.
8. Focused fields show an accent border and a soft ring, which stay visible inside the header pane.
9. The exchange rate is read-only when the supplier or customer currency is the organisation home currency. The field still submits. Posted documents stay locked.
10. A saved master code is read-only. GL codes, departments, cost centres, VAT rates, customers, suppliers, products, currencies, and transaction types take their code on create. The edit form shows the code and does not accept a new one. Updates omit the code. Postgres rejects a rename.

Form buttons on the light page stay the document form set: `quiet` (white, 1px border), `primary` (accent fill), and `danger`. In a grid row, Edit and View are text buttons in the accent colour and Remove is red.

### Form layout principles

These apply to the customer, supplier and organisation page forms and to the product, transaction type, currency, GL code and VAT rate dialogs. The document screen keeps its own layout. The classes are in `src/components/RecordForm.module.css` and the helpers `exact`, `slot` and `tall` are in `src/components/recordForm.ts`.

1. Two columns on a shared grid with explicit rows (`layout`, `left`, `right`, `r1` to `r10`), so the edit boxes on the left and the right share their top edges. Below 1200px the form falls back to one column.
2. No section headings. Group fields by position instead.
3. A width follows the value the field accepts. A short fixed value gets a fixed width (`fixed` with `exact`), free text grows (`grow`), and two related fields share equal halves (`pair`). Related edges line up, for example the payment terms right edge matches the code right edge.
4. No placeholder text in any edit box. A placeholder looks like a real value. An empty select shows a blank option and an empty pick list shows a blank button.
5. A tall text area fills the gap beside the rows it spans (`tall`). Long notes take the full width of the form.
6. Tab order runs down the left column and then down the right. Dialogs use `flow` to fill two columns the same way.
7. Every single line control is 36px high (`--control-height`).
8. Verify by measuring the edit boxes with `getBoundingClientRect`, not the labels.

#### Settings tabs

The Ask Qula, Access Point and Accounting tabs of the organisation edit follow the same principles. Each is `tab` (a scroll area) holding sections, and a section is one form on `recordStyles.layout` with `slot()` rows, as in Details. The styles that belong only to the tabs (the section gap and divider, the footer of buttons, the help text under a field, the tick box with its words, and the tables below the forms) are in `src/components/org-settings/SettingsTab.module.css`. A pick list that is too long for a select, a GL code or a Peppol scheme, is `OptionLookup` (`SchemeLookup` is the scheme version of it). It posts its choice under `name`, and `data-lookup` carries the name so a test can find it.

The one Save button of the organisation edit sits outside the settings forms and submits the open tab's form by its id. A settings form starts with a hidden submit button (`defaultSubmit`), so Enter in a field saves instead of pressing the first visible submit button, which is Test connection. The Accounting save (`saveAccountingSettings`) writes the accounts, the ledger settings, the export start date and the Access Point settings, and the database cannot do those as one. So it checks everything it can before the first write (the dates, and `accessPointProblem` in `src/lib/access-point-save.ts`), and a write that still fails names what was already saved. `writeAccessPointSettings` returns its failure as a message, and `saveAccessPoint` and `testAccessPoint` turn it into a redirect.

### Loading data for a page

Every page that lists rows starts its data read at the same time as the workspace load, not after it. The workspace (profile and access) and the page data are each a database round trip, and chaining them made every grid wait twice.

1. `getOrganisationScope()` in `src/lib/data.ts` returns the organisation from the `fintran-organisation` cookie. With no cookie it waits for the workspace. `forOrganisation(load)` runs a read for that organisation as soon as it is known.
2. A data function that lists rows calls `getOrganisationScope()` for the organisation id. It does not call `getWorkspace()`.
3. A page starts the read first, then awaits the workspace to check the person is signed in and has an organisation, then awaits the read. For example `const listed = listParties("customers"); const workspace = await getWorkspace(); ... await listed`.
4. Row level security limits every query to organisations the signed in person can open, so a stale cookie reads no rows. It never reads another person's rows.
5. A link to a page of rows uses `prefetch` on the `Link`, as the sidebar does, so the page is fetched before the click and a visited page is reused for five minutes. A link without it waits for the server after the click. The Admin tiles, the Transactions tiles and the Home shortcuts all use it. A save clears the cached page.
6. Pages that need the organisation name, role or memberships still await the workspace, because those come from it.

### Orders and requisitions

Every transaction type runs through the one document screen, `DocumentManager` and `DocumentForm`. The type's kind decides the lifecycle. `isOrderKind` in `src/lib/transaction-types.ts` is true for an order or a requisition. For those the screen shows Activate, Close, Reopen and Cancel in place of Post and Void, offers the statuses Draft, Active, Closed and Cancelled in the status filter, and leaves out Readiness, the EN 16931 download and the e-invoice panel. The status stored as `open` is always shown as Active (`documentStatusLabel`). An active order is still editable. A closed or cancelled one is read-only. The buttons call the `setOrderStatus` action, which calls the `set_order_status` database function. The rules are enforced in the database, so the screen only decides what to show. `supabase/tests/order_lifecycle.sql` checks them.

#### Save before acting

A button on the open document that changes its status, or makes another document from it, never loses what is on the screen. When the form has unsaved changes, Post, Activate, Close, Cancel, Create invoice and Create credit note save first and act second, in one step, and the label says so: "Save and post", "Save and activate order". If the save fails its errors are shown, the action does not run and the document stays as it was. With nothing unsaved the button runs the action as before. Reopen is only offered on a closed order, which cannot be edited, so it never has anything to save.

The button submits the document form with `then_action` set (`DOCUMENT_FORM` in `document/shared.ts`). `saveDocument` saves, and only if that worked runs the action on the saved document through `runFollowOn`, which calls the same server actions as the plain buttons. `src/lib/follow-on.ts` lists which actions may follow which save, and anything else is ignored. A posted document saves nothing, because its paid amount is worked out from payments, and the one action that can follow is Create credit note. The form counts as changed when it is a new document, when a field has been edited, or when its lines differ from the saved ones. From order brings lines into the form in the browser, so it changes nothing on the server and needs no save.

Linked documents, Credit notes and Bring in from an order are dialogs in `src/components/OrderDialogs.tsx`, built on `FormModal` like the line editor. Void is a `FormModal` too. No panel on a document floats over it. Bring in lists each order's lines with a tick box, so single lines can be brought in. An order or a requisition has a Linked documents dialog. It lists the documents made from it. While it is active the document also has a Create invoice button, or Create purchase order on a requisition, which calls the `createFromOrder` action. When more than one type could be created the button opens the panel to choose. An invoice that is not locked has a From order button beside the Order number field on the Document tab, which turns blue once a supplier or customer is chosen. It lists the active orders of the chosen supplier or customer that have something left, and brings their lines in with what is left, in the browser, to be saved with the invoice. An order closes by itself when posted invoices cover every line. `supabase/tests/order_auto_close.sql` checks it.

#### Order quantity rules

How much of an order line is used is worked out in one place, `private.order_line_used`:

> used = quantity on invoice lines drawing on the order line that are not void (draft and posted) − quantity on posted credit note lines marked Return to order whose credited line draws on the order line

The view `public.order_line_usage` gives the three figures each order line shows. Invoiced is posted invoice quantity less returned credit quantity. Reserved is draft invoice quantity. Left is the order quantity less Invoiced and Reserved. A draft still holds quantity, so two people cannot over-invoice an order, and it is shown apart as Reserved. The screen, Worth a look and Ask Qula read the view through `loadOrderLineUsage` in `src/lib/order-data.ts`, and the over-invoicing check in `enforce_source_line` and Create invoice (`create_from_order`) use `order_line_used`. The source line is locked while the check runs, so two invoices cannot both take the last unit. `supabase/tests/concurrency/last_unit.sh` shows that with two database sessions.

`transaction_headers.closed_by_system` says who closed an order. `private.sync_order_closure` closes an active order when Invoiced covers every line and sets the flag. `set_order_status` clears it, so closing or reopening by hand is never a system close. When an invoice is voided, or a credit note that returns quantity is posted, an order the system closed reopens to Active and the flag is cleared. An order closed by hand stays closed, and Worth a look lists it under "Closed orders with quantity left". The `zzzz_sync_orders_after_status` trigger runs this whenever an invoice or credit note is posted or voided. Each automatic close and reopen is in the audit log with a `reason` in the new values, which `write_audit_log` adds from the `fintran.audit_reason` setting.

A credit note line can name the invoice line it credits in `transaction_lines.credited_line_id`, a same-organisation reference to a line on the credit note's preceding invoice. `returns_to_order` is allowed only when that invoice line came from an order, and such a line needs a quantity. The quantity credited against one invoice line, across posted and draft credit notes, cannot exceed that line (`enforce_credited_line`). Create credit note copies each line with `credited_line_id` set and what is left to credit, and ticks Return to order when the invoice line came from an order. The line editor shows the tick box so it can be unticked for a price-only credit. A returning line counts only once the credit note is posted. Voiding a credit note that returned quantity is refused once that quantity has been invoiced again. Otherwise the order closes again if it is covered.

Worth a look also lists "Drafts holding order quantity": draft invoices more than 14 days old, counted from when they were created, that draw on an active order, with the quantity held. The Linked documents dialog on an order lists the documents drawing on it, drafts included, with links. `supabase/tests/hardening_phase4.sql` checks the database rules and `src/lib/insights.test.ts` the 14 day rule.

An invoice can draw on several orders of one supplier or customer, because the link is on each line. Lines that came from another document show it in an Order column on the line grid. The header reference lists the number of every order the lines came from and is kept in step as lines are brought in or removed (`replaceLines` in `DocumentManager`), unless the person has typed their own. On a purchase that reference is Order number. On a sale it is Sales order, and Customer order number holds the customer's own number. In the UBL the two travel in one `OrderReference`, as `ID` and `SalesOrderID`. When there is only a sales order reference the `ID` is `NA`, and `NA` is read back as no purchase order reference. The Peppol BIS Billing 3.0 syntax guide says so for `cac:OrderReference/cbc:ID` and for `cbc:SalesOrderID`: where a sales order reference is given and there is no purchase order reference, use `NA`, because the element is mandatory in UBL. The value is the constant `ORDER_PLACEHOLDER` in `src/lib/einvoice/ubl.ts`. The same guide allows one order reference at header level and, on a line, only the buyer's order line identifier (BT-132, `OrderLineReference/LineID`), not an order number. A line reference needs no order reference at header level, with one exception in the 3.0.21 Schematron: rule NL-R-009 requires `cac:OrderReference/cbc:ID` when the supplier's address is in the Netherlands. For such a supplier with no order number the generator writes the placeholder. Each case has a golden file, `order-buyer-only`, `order-sales-only`, `order-both` and `order-line-reference`, in `einvoice/fixtures` with its semantic JSON in `supabase/tests/fixtures/en16931`. `src/lib/einvoice/order-reference.test.ts` checks that each is generated exactly, reads back to the same JSON, and passes XSD, EN 16931 and Peppol validation with no findings. A line has an Order line field for it, `transaction_lines.order_line_reference`, which is carried from an order line to the invoice line made from it and written after the line amount in the UBL. The printed form can show an Order column on its lines, naming the order each line came from. It is chosen in the form designer and looked up only when the layout uses it. A document made this way lists the one it came from in the same panel. The line grid of an order that is no longer a draft shows Invoiced, Reserved and Left for each line. Each line carries its stored `id` to the browser and back, and `sourceLineId` when it came from another document, so a save keeps the links. `supabase/tests/order_links.sql` checks the rules.

How far an order is invoiced is worked out in one place, `orderProgress` in `src/lib/order-progress.ts`. The limit is by quantity, so each line's invoiced share is valued at the order's own nett amount, which gives one figure for an order whose lines have different units. A page that lists only orders shows Invoicing, Invoiced and To invoice in place of Readiness, Paid and Amount due, and has a filter for not, part and fully invoiced. `listOpenOrders` in `src/lib/order-data.ts` reads the open orders with their progress in the home currency for the home page and Ask Qula.

### Customer and supplier summary

The customer and supplier form has a summary beside it, `PartySummary`, and its field layout is unchanged. The form has light section headings: Details and Contact at the top, Street address, then Town and country beside Tax and e-invoicing. Each heading takes a grid row of its own on its side (`sectionHeading` in `RecordForm.module.css`), and the other side of that row is another heading or empty, so every row of fields still lines up left and right. The summary has an e-invoicing check and the history with that party. The check (`src/lib/party-readiness.ts`) reads the form as it is typed: name, postal address, Peppol ID and VAT number. For a customer the first three are required, because a sales e-invoice is refused without them. For a supplier every item is advisory. The history is read by the `loadPartySummary` action when the form opens, and worked out by `buildPartySummary` in `src/lib/party-summary.ts`: what is due on posted invoices less credit notes, the part past due, the total this year, active orders with what is left to invoice, and the six latest documents with links. Amounts are in the party's currency. A new record shows only the check. Below 1860px wide the summary sits under the form so the two columns of fields keep their width.

### Dates

A date in a grid is shown as 18 Oct 2026: day, short month and year. `formatDate` and `formatDateTime` in `src/lib/dates.ts` do it. The parts are fixed and the region decides their order and wording, so a browser set to US English reads Oct 18, 2026. `useRegion` in `src/components/useRegion.ts` gives the browser's language and time zone. The server and the first render in the browser use the default, `en-IE` and `Europe/Dublin`, so the page matches what the server sent, and the browser's own setting follows. A calendar date has no time zone and never shifts by a day. A date column sorts and exports by its stored value, `2026-10-18`, so sorting is by time and Excel gets a plain date. Date inputs are the browser's own and already follow the region. Pages built on the server, such as the stored e-document view and printed forms, use the default region.

### Forms that can fail

React resets a form after its `action` runs, which wipes the entries when a save returns an error. A form whose save can fail uses `onSubmit={keepEntries(action)}` from `src/components/keepEntries.ts` with the action from `useActionState`, in place of the form's `action`. The data goes through a transition and the form stays as the person filled it in. The sign in and sign up forms, and the one button forms that remove or post a row, keep the plain `action`.

### Grids

A page whose main content is a `DataGrid` is laid out so the grid fills the screen. The page is a column, the page's section takes the height that is left, and the grid panel (`gridPanel` in `OpsPage.module.css`) takes what the heading leaves. The rows scroll inside the panel and the header stays at the top. The footer, with the rows per page menu and the page buttons, stays at the bottom of the screen, also when there are only a few rows. This needs the `DataGrid` to be a direct child of the page's section. Below 860px wide the page scrolls as a whole and the grid keeps its natural height.

#### Excel export

Every `DataGrid` has an Excel button and a Fields menu in its footer, beside the rows per page menu. The button downloads the rows that match the search, sorted as shown, across all pages. The grid does not call an API of its own. A page loads its rows on the server and hands them to the grid, and a row can carry more than the columns display. The export only reads what the row already holds.

Fields offered are the displayed columns, which are ticked, plus the grid's `exportFields`, which are off until ticked. A column can set `exportValue` for a plain value, otherwise its `sortValue` is used. Right aligned columns whose values are all numbers are written as numbers. The choice is remembered in the browser under `fintran.grid-fields.{form}`. `src/lib/export/xlsx.ts` writes the file with fflate. It has no other dependency.

#### Spreadsheet safety

A spreadsheet runs a text cell as a formula when it starts with `=`, `+`, `-` or `@`, so a supplier could be named to run one on whoever opens an export. Every download goes through one helper per format, and nothing else builds export rows. `src/lib/export/download.ts` is the only file that hands the browser a file. It offers `downloadCsv` and `downloadXlsx`.

- CSV is built by `buildCsv` in `src/lib/export/safe-cell.ts`. Every field is quoted and a quote is doubled. Text that starts with `=`, `+`, `-`, `@`, a tab or a carriage return gets a leading apostrophe. A value that is only a number, such as `-1,234.50`, is left as it is, so a negative amount is still a number.
- XLSX is built by `buildXlsx`. A number is a numeric cell and a date is a date cell. Everything else is an explicit inline string cell, including text that turns up in a number or date column. The writer has no formula cell, and it does not use a library that could infer one.

`src/lib/export/safe-cell.test.ts` and `xlsx.test.ts` check both, and one test searches `src` for any export that bypasses the helpers.

#### Grid lines

Every `DataGrid` has a grid lines button in its footer, beside the rows per page menu. So do the line item grids on a transaction document and on the e-invoice import. The hook is `useGridLines` in `src/components/GridLines.tsx`. Each click steps through row lines (the standard look), row and column lines, column lines and no lines. The choice is remembered in the browser for each grid under `fintran.grid-lines.{form}`.

### Ask Qula

The sparkle button opens a sheet fixed to the right edge, from the bottom of the title bar to the bottom of the viewport, 400px wide. It slides over 480ms. Escape, Close, and the sparkle button dismiss it. The conversation is kept in `sessionStorage` under `fintran.ask-qula.{organisationId}`. The drawer is `src/components/AskQula.tsx`. The answer, with its tables, charts, message blocks, document cards, proposal cards and ratings, is in `src/components/ask-qula/Answer.tsx`. The stored conversation, its message types and the session storage helpers, is in `src/components/ask-qula/storage.ts`.

Ask Qula has two modes. With AI off it matches a fixed set of keyword questions. With AI on, an owner or admin has chosen a provider and the question goes to a model with read-only tools. The answer streams into the chat as it is written. The server sends one JSON event per line (`status`, `text`, `docs`, `block`, `followups`, `done`, `error`), and `src/lib/ask-stream.ts` reads them on the client. A limit, a missing key, or a provider failure before any text falls back to the keyword answer.

Answer speed is measured. Each AI answer writes one `askQula` line to the runtime log with the preparation time, the time to the first text, each model turn, each lookup and the token counts, including tokens read from the provider's cache. Lookups take about 100 ms, so the time is in the model turns. Payment lookups: `search_payments` finds payments, receipts and refunds by party, date, kind, amount and unallocated balance (posted unless a status is asked for). `top_parties` takes metric `owed` to rank by what is still due after payments and credit notes (`home_amount_due`, less the balance of the party's credit notes; money received but not yet applied is not taken off), and `aging_summary` and the overdue search use the calculated amount due and treat a credit note's balance as coming off what is owed. To keep them short, the server builds the table for `search_payments`, `search_transactions`, `aging_summary`, `totals_by_period`, `top_parties` and `vat_summary` from the lookup's own figures (`src/lib/ai/blocks.ts`) and tells the model not to write it again, the model is told to make all its lookups in the first turn and to answer in a few sentences, the fixed instructions and tools are marked for Anthropic prompt caching, and the four fixed suggestion buttons skip the model and use the keyword answers.

The tools are in `src/lib/ai/tools.ts`: transactions, ageing, totals by period, top suppliers and customers, VAT by rate, open orders with what is left to invoice, parties, products, change history (owners and admins), e-documents, readiness and help. Totals read up to 5,000 rows with the filters in the query, and report when they were cut short. Amounts in totals are in the home currency. The model also has three presentation tools, `show_table`, `show_chart` and `suggest_followups`, which read nothing. A table can be downloaded as CSV, through the same `downloadCsv` helper as every other export. Cards for documents are added from the tool results.

Ask Qula explains e-invoice problems. `src/lib/einvoice/rule-help.ts` holds plain English for the rules people hit most: what is wrong, what to change and where (a supplier, customer or organisation record, the document header or lines, or VAT rates). Rule families such as `BR-CL-`, `BR-E-` and `PEPPOL-` have a general entry. `get_e_document`, `get_transaction` (drafts), `readiness_issues` and `explain_rule` add this as a `help` object to each issue, and the prompt tells the model to use only that fix and screen. An "Ask Qula to explain" button (`AskExplainButton`, shown only when AI is on) sits on the e-document validation list and the readiness list. It opens the chat and sends the question through `src/components/askBus.ts`.

Ask Qula can do two things for a person, and only after they press Confirm: post a draft document and add a supplier or customer. Actions are a separate switch, `ai_settings.actions_enabled`. It is off for every organisation until an owner or admin ticks Allow actions on the Ask Qula settings screen, and it can only be on while AI answers are on. Switching answers off switches actions off (`ai_settings_actions_guard`). While it is off the model is not given the `propose_action` tool, nothing can be proposed, and the action route refuses every token.

The model can only propose. `src/lib/ai/actions.ts` checks the proposal against the data and builds the confirmation card from the database, never from the model's text. For a post the card shows the type, the supplier or customer, the date and due date, the number (for a type numbered on posting, "Next number: INV-00043 (may change if another document posts first)"), the nett, VAT and total in the document currency, the VAT breakdown and the readiness result. A draft with a readiness error gets a card with no token, so there is no Confirm button. For a new supplier or customer the card shows every field that will be saved, with a blank shown as blank. Every card is labelled "Proposed by Ask Qula".

The token is signed with HMAC SHA-256 using the e-invoice signing key under its own prefix. It names the action, the person and the organisation, carries a random part, and runs out after ten minutes. Before the token is returned, `propose_ai_action` writes an `ai_actions` row with `status` `proposed`, the SHA-256 of the token in `token_hash` (the token itself is never stored), `expires_at`, the document in `target_id`, that document's `updated_at` in `target_version`, and the card in `proposal`. A newer proposal by the same person for the same thing marks the older one `superseded`.

Confirm sends the token to `POST /api/ask-qula/action`. The route checks the signature, the person and the open organisation, then calls `confirm_ai_action` with the hash. One `update` moves the row from `proposed` to `confirmed`, and only if it has not run out and belongs to this person and organisation, so a token works once. For a post it then refuses if the document is no longer a draft or its `updated_at` differs from `target_version`, and the row becomes `failed`. Only then does the route do the work, with the person's own database session, so row level security and the posting rules still apply, and it runs the same checks again. `finish_ai_action` records a failure. A token presented late is marked `expired`. Posting runs `postDocumentNow` (`src/lib/post-document.ts`), the same code as the Post button. Adding a party runs `createParty`, the same code as the form. People cannot write `ai_actions` rows themselves. Owners and admins see the latest proposals and how each ended on the Ask Qula admin page. `supabase/tests/hardening_phase2.sql` and `src/lib/ai/actions.test.ts` check these rules. The model also has `draft_reminder`, which writes a payment reminder for an overdue sales document from a fixed template, with buttons to copy it or open it in the person's email. Nothing is sent.

People can rate an answer with a thumb, and give a comment on a thumbs down. The rating goes to `POST /api/ask-qula/feedback` and `record_ai_feedback`. The question and answer are stored with the rating only when an owner or admin has switched on `ai_settings.log_answers`, which is off by default. Switching `log_answers` on needs a second notice, "Questions and answers will be stored for {n} days and visible to owners and admins." Who accepted it and when is kept in `log_notice_accepted_by` and `log_notice_accepted_at`. The notice is needed again when the number of days changes while keeping is on. The `ai_settings_log_answers_guard` trigger enforces this, so the screen cannot skip it. The stored text is kept for `ai_settings.answer_retention_days`, 30 unless changed and from 1 to 365. `private.purge_ai_feedback_text()` then clears `question`, `answer` and `comment` and keeps the rating. It also marks unconfirmed Ask Qula proposals as expired. pg_cron runs the job `purge-ai-feedback-text` at a quarter past every hour, and `private.purge_ai_feedback_text_nightly()` does the work only in the hour that is 03:00 to 03:59 in Europe/Dublin, because pg_cron keeps time in UTC and Dublin moves with summer time. Only owners and admins can read `ai_feedback`. `supabase/tests/hardening_phase3.sql` checks these rules. The Ask Qula admin page shows the counts and the latest low ratings. A Clear button in the chat forgets the conversation, which is kept only in the browser session.

Ask Qula knows the page. A screen that has a record open calls `useAskContext` (`src/components/askContext.ts`), and the chat sends it with the question so "this invoice" means the open one. The transaction screen does this. An e-document page is read from the address. The server only accepts a known shape for it. Ask Qula cannot create, change, post, or delete records itself. The only changes it can make are the two actions a person confirms.

## Screens

| Path | What it shows |
| --- | --- |
| `/login`, `/signup` | Email sign-in and account creation |
| `/` | Home dashboard for the open organisation: a full width welcome banner that also carries the workspace facts, document counts, documents posted in each of the last six weeks, shortcuts, and the five latest changes for owners and admins in a column that runs from the cards to the bottom of the shortcuts. Styles are in `src/components/Home.module.css`, counts in `src/lib/home-data.ts`. A "Worth a look" card (`HomeInsights`, rules in `src/lib/insights.ts`) streams in after the rest: past due documents, drafts that cannot be sent as e-invoices (newest 10 checked), possible duplicates, unusually large documents, what falls due in 7 days, open orders still to invoice and open orders that are fully invoiced and can be closed. Three payment rules were added: invoices part paid and past due, money on account (posted payments, and credit notes with a balance, left unapplied for more than 7 days) and likely matches (an unapplied receipt, or payment to a supplier, equal to what is open on exactly one invoice of that party in the same currency). A credit note is never reported as overdue or due soon, as its amount due is a balance it still has to give. Orders and requisitions are left out of the invoice rules. The rules are fixed and use no AI. Ask Qula reads the same list through its `insights` tool. |
| `/transactions` | Transaction types, with draft, posted, and void counts |
| `/transactions/{code}` | Document list for that type, or the payment list when the type is a payment or receipt. `?new=1&party={id}&allocate={documentId}:{amount},…` opens a new payment already allocated. Nothing links to it now: the invoice screens no longer have record buttons |
| `/transactions/{code}` with a document open | The shared entry form. A payment or receipt opens the payment form |
| `/customers`, `/suppliers` | Parties |
| `/e-documents` | Received and sent e-documents, filtered by status, party, date, and number |
| `/e-documents/{id}` | The import form when the file is an inbound valid invoice. Otherwise a read-only view (`EDocumentView`, styles in `EDocument.module.css`): the invoice facts, seller and buyer, lines and totals, then validation and history, with a link to the purchase or sales document it belongs to. The view reads the stored XML again, so a file stored by an earlier reader shows what the current reader finds. The import form is `ImportEInvoice` in `src/components/ImportEInvoice.tsx`, a shell over `src/components/import-einvoice/`: `useImportForm` (the lists it loads, the choices made, what blocks Save and the submit handler), `useImportSplit` (the draggable split between header and lines), and the panels `HeaderPane`, `TotalsSummary`, `LinesPane`, `LineCoding` and `CreateSupplierDialog`. |
| `/admin` | Links to setup lists |
| `/gl-codes`, `/departments`, `/cost-centres`, `/vat-rates`, `/currencies`, `/bank-accounts`, `/products`, `/transaction-types` | Setup grids |
| `/organisations` | Organisations in the tenant, defaults, and logo. The edit has tabs for the organisation's settings: `?edit={id}&tab=ask-qula`, `access-point` or `accounting`, for owners and admins |
| `/access` | Grants for the open organisation |
| `/forms`, `/forms/{code}` | Print layout for a transaction type |
| `/history` | Audit log, owners and admins |
| `/ask-qula` | Redirects to the Ask Qula tab of the organisation edit for the open organisation. A member goes to Admin |
| `/access-point` | Redirects to the Access Point tab. A member goes to Admin |
| `/accounting` | Redirects to the Accounting tab. A member goes to Admin |
| `/journal-export` | The export batches and the preview that makes a new one. Owners and admins. A member is sent back to Admin |
| `/print/{code}/{id}` | Printable document, or a printed payment, receipt or refund when the code is a payment type. Print and PDF. This page is outside the app shell |
| `/defaults` | Organisation defaults |

The title bar Back control returns to where the person came from, or closes a fill-page form. `NavigationHistory` (in the root layout, so it also covers the print pages) records each screen visited in a tab in session storage (`qula.nav`, kept in `src/lib/nav-store.ts`), using the rules in `src/lib/nav-history.ts`. A screen is a path. Moving between addresses of the same screen (a filter, a save that reloads the page, a message) changes the top entry and adds none, so Back from a report whose filter was changed twice still goes to the screen before the report. The record keeps the latest address of each screen, so coming back brings back its filters, and it drops the one-off signals `open`, `error`, `message`, `ask`, `edit` and `tab`, so coming back never reopens a document or an organisation, or repeats a message. The browser's own back and forward buttons are noticed through `popstate`, and the record is cut back to the screen they return to. The login and sign-up screens start the record again. `useNavHistory` gives `goBack(fallback)`: it takes the top entry off and pushes the one below it, and when there is none it pushes `fallback`, the screen's usual parent from `src/lib/previous-page.ts`. A link that opens a document (`?open=`) marks its entry `arrivedOpen`: while that document is open, Back goes straight to where the link was instead of closing it, and once it has been closed (or when the person opened a form themselves) Back closes the form. The Back links on the print pages and the e-document page are `BackLink`, an ordinary anchor to the fallback that goes back through the same record. `menuItemFor` in the same file says which main menu item a screen sits under, and the sidebar highlights that item. Where it was not recorded the older fixed parent still applies, so a page opened by its address goes to the screen that leads to it (Access Point and Ask Qula to Admin). On a transaction page the title bar shows the type's name with its code after it (Supplier payment (PPY)). The page registers the name through `useRegisterPageLabel` in `FormChrome.tsx`. A transaction, print or form address that uses an old type code, such as `/transactions/SI`, is redirected to the current code by `src/lib/legacy-type-codes.ts`, with its query string kept.

## HTTP routes

These are the route handlers. Writes that belong to a form go through server actions, listed in the next section.

| Method and path | Auth | Behaviour |
| --- | --- | --- |
| `GET /auth/confirm` | Public | Exchanges an email `code`, or verifies `token_hash` and `type`, then redirects to `/`. A bad link redirects to `/login` with an error. |
| `POST /api/ask-qula/action` | Member of the organisation in the signed token | Body `{ token }`. Runs an action the person confirmed. A token works once. 400 for a token that is unknown or has run out. 403 when actions are switched off for the organisation. 409 for a token already used, a document that changed after it was proposed, or an open organisation that is not the one it was proposed in. |
| `POST /api/ask-qula/feedback` | Member of the named organisation | Body `{ organisationId, rating, question?, answer?, comment? }`. Rating is 1 or -1. |
| `POST /api/ask-qula` | Member of the named organisation | Body `{ question, organisationId, history?, context?, stream? }`. Question length 1–1,000. With `stream: true` it returns `application/x-ndjson`, one event per line. Otherwise it returns `{ intent, text, docs?, blocks?, followups? }`. `intent` is `transactions`, `documents`, `aging`, `help`, or `ai`. A tampered organisation cookie returns 403. |
| `POST /api/einvoice/inbound` | Signed in, open organisation | Multipart field `file`, a UBL Invoice or CreditNote. Stores it when the buyer Peppol ID, or the buyer VAT number when the organisation has no Peppol ID, matches that organisation. Returns `{ id }`. |
| `POST /api/einvoice/outbound/{headerId}` | Signed in, open organisation | Builds UBL from `en16931_document`, runs the UBL XSD and then Schematron, and stores the file. Returns `{ id }`. |
| `GET /api/einvoice/{id}/xml` | Signed in | Downloads the stored XML via `e_document_xml`. `Content-Type: application/xml`. |
| `GET /transactions/{code}/{id}/en16931` | Owner or admin | Downloads `en16931_document` as pretty JSON. |
| `GET /organisation-logo/{organisationId}` | Member of that organisation | Streams the current logo, or `?object=snapshots/{headerId}` for the copy taken at posting. A missing file is 404, including for a stranger, so the URL does not reveal membership. |
| `GET /api/spelling-dictionary` | Public | British English affix and dictionary files for the in-form spell checker. Cached for a day. |

Ask Qula suggestions shipped with the client are “What is overdue?”, “Recent transactions”, “Draft transactions”, and “Received e-documents”.

## Server actions

Server actions run on the server with the user session and return `{ error }` or `{ message }` (`ActionState`), or redirect. They live in `src/lib`.

| Module | Functions | What they change |
| --- | --- | --- |
| `actions.ts` | `signIn`, `signUp`, `signOut`, `selectOrganisation` | Auth session and the organisation cookie |
| `actions.ts` | `createTenant`, `createOrganisation`, `deleteOrganisation`, `grantAccess`, `revokeAccess` | Tenant, organisation, and access RPCs |
| `reference-actions.ts` | `createReference`, `updateReference`, `deleteReference` | GL codes, departments, cost centres |
| `payment-actions.ts` | `savePayment`, `postPayment`, `voidPayment`, `deletePayment`, `applyAllocations`, `allocateOldestFirst`, `removeAllocation`, `updatePaymentNotes`, `loadOpenItems`, `loadPayment`, `loadDocumentPaymentsTab`, `createStandardPaymentTypes` | Payments, receipts and refunds, and allocations. `payment-data.ts` lists payments, open items and a document's allocations. `payments.ts` holds the pure rules and has tests |
| `bank-account-actions.ts` | `createBankAccount`, `updateBankAccount`, `deleteBankAccount` | Bank accounts. `bank-accounts.ts` reads the form and `bank-account-data.ts` lists the rows, currencies and Current Asset GL codes |
| `currency-actions.ts` | `createCurrency`, `updateCurrency`, `deleteCurrency`, `updateOrganisationDefaults` | Currencies, defaults, logo, and `rename_organisation` |
| `transaction-type-actions.ts` | `createTransactionType`, `updateTransactionType`, `deleteTransactionType` | Transaction types |
| `party-actions.ts` | `createParty`, `updateParty`, `saveSupplierPeppol`, `deleteParty` | Customers and suppliers |
| `settings-actions.ts` | `saveAiSettings`, `testAiConnection`, `setSecret`, `clearSecret`, `saveAccessPoint`, `testAccessPoint`, `lookupParticipant`, `registerParticipant` | Ask Qula settings, Access Point settings, and encrypted secrets |
| `product-actions.ts` | `loadProductChoices`, `createProduct`, `updateProduct`, `deleteProduct` | Products |
| `form-actions.ts` | `saveTransactionForm` | `transaction_forms.layout` |
| `document-actions.ts` | `saveDocument`, `postDocument`, `voidDocument`, `createCreditNote`, `deleteDocument`, `createFromOrder`, `setOrderStatus` | Documents, for both directions |
| `party-summary-actions.ts` | `loadPartySummary` | Read-only. What a customer or supplier owes or is owed, money on account and recent payments, for the summary beside the party form |
| `readiness-actions.ts` | `loadTransactionReadiness` | Read-only `en16931_readiness` for a list of headers |
| `approval-actions.ts` | `loadApprovalStatus`, `loadPriceChecks`, `requestApproval`, `approveDocument`, `rejectDocument` | Read where drafts stand on approval and each invoice line against its order price. Ask for, give or refuse approval through `request_approval`, `approve_document` and `reject_document`, then reopen the document |
| `payment-run-actions.ts` | `loadRunnableInvoices`, `loadPaymentRunApproval`, `createPaymentRun`, `requestRunApproval`, `approveRun`, `rejectRun`, `postPaymentRun`, `removeRunPayment`, `cancelPaymentRun` | The Payment runs screen: the invoices a run can pay, where each run stands on approval, making a run through `create_payment_run`, asking for, giving and refusing approval of a run, posting it, taking a supplier out and cancelling it. Each approval call sends the emails it queued |
| `aged-actions.ts` | `loadAgedLines` | Read the documents and unapplied payments behind one party's row on an ageing report, through `aged_lines`. Read only. |
| `payment-approval-actions.ts` | `loadPaymentApprovalStatus`, `requestPaymentApproval`, `approvePayment`, `rejectPayment` | Read where draft payments stand on approval, and ask for, give or refuse approval through `request_payment_approval`, `approve_payment` and `reject_payment`. Each sends the emails the call queued. `savePayment` with `then_action=request_approval` saves and then asks |
| `approval-rule-actions.ts` | `createApprovalRule`, `updateApprovalRule`, `deleteApprovalRule` | The approval rules screen. The type is set when the rule is created and cannot change |
| `journal-actions.ts` | `saveAccountingSettings`, `createJournalBatch`, `journalBatchCsv` | The Accounting tab of the organisation edit saves the seven accounts and the start date for the organisation named by the form (`settingsOrganisation` in `org-settings.ts` checks the owner or admin role for it). The Journal export screen makes a batch through `create_journal_batch` and downloads one: `journalBatchCsv` reads `journal_batch_lines_for` (which writes the audit record) and the browser builds the CSV with `buildCsv` |
| `ledger-actions.ts` | `saveJournal`, `deleteJournal`, `reverseJournal`, `postOpeningJournal`, `saveLedgerSettings`, `switchLedgerMode`, `ledgerExport`, `loadSourceLedger` | The Ledger screens. `saveJournal` saves a manual journal through `save_manual_journal` and, when asked, posts it through `post_manual_journal`: a draft that cannot be posted stays saved and its id comes back. `reverseJournal`, `deleteJournal` and `postOpeningJournal` call the matching functions. `saveLedgerSettings` (owners and admins) and `switchLedgerMode` (owners, through `set_ledger_mode`) are for the organisation the Organisations screen names, not only the one the person works in. `ledgerExport` reads the chart of accounts or every posted entry line in pages of 1,000 and the browser builds the CSV. `loadSourceLedger` reads the entries of one document or payment for its Ledger tab. All are for owners and admins |

`saveDocument` sends this JSON to `save_document`:

`id`, `transactionTypeId`, `transactionDate`, `dueDate`, `supplierId`, `customerId`, `partyName`, `contactDetails`, `notes`, `currencyId`, `exchangeRate`, `orderNumber`, `supplierReference`, `supplyDate`, `precedingHeaderId`, `precedingReference`, `precedingDate`, `buyerReference`, `contractReference`, `paymentTerms`, `invoicePeriodStart`, `invoicePeriodEnd`, `paymentMeansCode`, `roundingAmount`, `flex1`–`flex5`, and `lines`.

Each line sends `productId`, `description`, `glCodeId`, `departmentId`, `costCentreId`, `vatRateId`, `quantity`, `price`, `discountAmount`, `unitCode`, `lineNote`, and `sellerItemId`.

The import screen calls `import_e_document` directly. Reject calls `reject_e_document` directly. Both use the browser Supabase client and the user session.

## Database functions

These are the `public` functions the app is allowed to call. Arguments match `src/lib/database.types.ts`.

| Function | Returns | Purpose |
| --- | --- | --- |
| `create_tenant(tenant_name, organisation_name, p_home_currency default 'EUR')` | JSON | Tenant, first organisation, home currency at rate 1, defaults, and owner access for the caller |
| `create_organisation(p_tenant_id, organisation_name, p_home_currency default 'EUR')` | uuid | Another organisation in a tenant the caller owns |
| `rename_organisation(p_organisation_id, p_name)` | void | Renames the organisation. The slug stays. |
| `delete_organisation(p_organisation_id)` | void | Deletes an organisation with no documents, unless it is the last organisation in the tenant |
| `grant_organisation_access(p_organisation_id, p_email, p_role)` | void | Grants access to an existing profile. An owner may grant any role. An admin may grant members. |
| `revoke_organisation_access(p_organisation_id, p_user_id)` | void | Removes a grant. An organisation keeps at least one owner. |
| `save_document(p_document jsonb)` | uuid | Inserts or replaces a draft header and its lines. Security invoker, so header and line policies still apply. |
| `post_document(p_header_id, p_logo_path default null)` | void | Posts a draft. Sales types that number on post take the next number here. |
| `void_document(p_header_id, p_reason)` | void | Voids a posted purchase with no effective allocation. A posted sale is corrected with a credit note. |
| `request_approval(p_header_id, p_note default null)` | void | Any member asks for approval of a draft purchase invoice or order that needs it (`private.approval_check`). Records who and when, and a fingerprint of the document |
| `approve_document(p_header_id, p_note default null)` | void | A role at least the one the rule needs. Refused for the person who asked, unless nobody else could decide (then `approval_self` is true). Only while the approval is waiting and the document is as it was |
| `reject_document(p_header_id, p_reason)` | void | Same role test. A reason is required |
| `approval_status(p_header_ids uuid[])` | rows | For drafts that need approval: state (required, requested, approved or rejected), the role asked for, why, who asked and decided, and whether the caller can decide. Documents that need none are left out |
| `request_payment_approval(p_payment_id, p_note default null)` | void | Any member asks for approval of a draft payment that sends money out and needs it (`private.payment_approval_check`): its home amount is at or above an active rule of its type, or its supplier's bank details changed inside the organisation's window. Records who and when, and a fingerprint of the payment and its planned allocations |
| `approve_payment(p_payment_id, p_note default null)` | void | An admin or owner (an owner only, for an owner rule) approves a requested payment. The person who asked is always refused, even when nobody else could decide it |
| `reject_payment(p_payment_id, p_reason)` | void | Refuses a requested payment with a reason, under the same checks as `approve_payment` |
| `payment_approval_status(p_payment_ids uuid[])` | rows | For draft payments that need approval: state, the role asked for, why (`amount`, `bank details` or `amount and bank details`), who asked and decided, and whether the caller can decide. Payments that need none are left out |
| `queued_payment_emails(p_payment_id)` | rows | The approval emails the caller queued for a payment that still wait to be handed to the mail adapter |
| `create_payment_run(p_run jsonb)` | uuid | Makes a run and one draft payment per supplier from the chosen invoices (`transactionTypeId`, `bankAccountId`, `paymentDate`, `notes`, `invoiceIds`). Each invoice must be a posted purchase invoice in the bank account's currency with something open and not already in a draft run. Each payment allocates the full open amount |
| `remove_run_payment(p_payment_id)` | void | Takes a payment out of a draft run. The payment stays as an ordinary draft |
| `cancel_payment_run(p_run_id)` | void | Cancels a draft run and deletes its draft payments, so every invoice is free again |
| `request_run_approval(p_run_id, p_note default null)` | void | Asks for approval of a draft run: its home total is at or above an active rule of its payment type, or a supplier in it had bank details change inside the window. Records a fingerprint of the run and of every payment and planned allocation in it |
| `approve_run(p_run_id, p_note default null)` | void | An admin or owner (an owner only, for an owner rule) approves a requested run. The person who asked is always refused |
| `reject_run(p_run_id, p_reason)` | void | Refuses a requested run with a reason, under the same checks |
| `payment_run_approval_status(p_run_ids uuid[])` | rows | For draft runs that need approval: state, role, why, who asked and decided, whether the caller can decide, the home total and the names of suppliers whose bank details changed recently |
| `post_payment_run(p_run_id)` | void | Posts every payment in a draft run, or none, after the approval check. A payment that belongs to a run cannot be posted by `post_payment` on its own |
| `queued_run_emails(p_run_id)` | rows | The approval emails the caller queued for a run that still wait to be handed to the mail adapter |
| `approval_queue(p_organisation_id)` | rows | What waits on the caller on approvals, for documents and for payments (`item_kind`): drafts they could approve or refuse (`waiting`) and their own that were refused (`refused`), oldest first. Feeds Worth a look and the home page count |
| `queued_emails(p_header_id)` | rows | The approval emails the caller queued for a document that still wait to be handed to the mail adapter |
| `record_email_result(p_id, p_error default null)` | void | Marks a queued email `sent`, or `failed` with the reason. Only the person who queued it, or an owner or admin |
| `price_checks(p_header_id)` | rows | For a purchase invoice, each line that came from an order line with both unit prices after discount, the percentage difference and whether it is over the tolerance. Nothing when no tolerance is set |
| `set_system_role(p_organisation_id, p_role, p_gl_code_id)` | void | Gives a GL code a system role (`debtors_control`, `creditors_control`, `vat_output`, `vat_input`, `retained_earnings`, `fx_difference`, `rounding` or `suspense`) and takes it from the code that held it. Owners and admins. Refuses a code of the wrong account type, one with another role, an inactive one and, for a control role, one used on lines or products |
| `set_system_roles(p_organisation_id, p_roles)` | void | Several roles at once, from an object of role to GL code id. One call is one transaction, so a refusal on one role leaves all of them as they were. The Accounting tab saves through it |
| `ledger_backfill(p_organisation_id)` | text | Posts every posted or void document, payment and allocation that has no ledger entry yet, in date order, and marks what earlier journal batches exported. Owners and admins. Posts nothing twice. Says how many entries and reversals it made |
| `ledger_reconciliation(p_organisation_id)` | rows of `check_name`, `ledger_amount`, `subledger_amount`, `difference` | Debtors, Creditors, each bank account and Balance, ledger against subledger. Owners and admins. Every difference should be 0 |
| `ledger_readiness(p_header_id)` | rows of `rule_id`, `severity`, `business_term`, `message` | The finding that an invoice or credit note has lines with no GL code in use, for the readiness panel. An error in both directions. Organisation members |
| `ledger_exported_postings(p_organisation_id)` | rows | Documents, payments and allocation entries posted dated in an exported period since the last export. Owners and admins |
| `set_ledger_mode(p_organisation_id, p_mode, p_reason)` | void | Owners only. Switches between `feed` and `book`, checks what each needs (go-live date, lock date, drafts) and records the reason in the audit log |
| `save_manual_journal(p_journal jsonb)` | uuid | Inserts or replaces a draft manual journal and its lines. Owners and admins |
| `post_manual_journal(p_entry_id)` | void | Posts a draft: balanced, two lines or more, no control account, codes in use, open date. Issues the entry number |
| `delete_manual_journal(p_entry_id)` | void | Deletes a draft manual journal |
| `reverse_journal(p_entry_id, p_date, p_description default null)` | uuid | Reverses a posted manual journal on a date on or after its own. Once only. Not the opening journal |
| `post_opening_journal(p_journal jsonb)` | uuid | Posts the opening balance journal once, dated the day before go-live. No control account |
| `ledger_journals(p_organisation_id, p_from, p_to, p_source, p_gl_code_id, p_limit, p_offset)` | rows | A page of journal entries for the Journals grid, newest first, with the total, whether each is reversed, the type code and id to open its source, and the count of all that match. Owners and admins |
| `trial_balance(p_organisation_id, p_from, p_to, p_department_id, p_cost_centre_id)` | rows | Each GL code with its opening balance, debits, credits and closing balance for the range, debits less credits. Owners and admins |
| `account_enquiry(p_organisation_id, p_gl_code_id, p_from, p_to, p_department_id, p_cost_centre_id)` | rows | One account's lines in the range with a running balance that starts from its opening balance, so the last one is the trial balance closing figure. Owners and admins |
| `account_opening(p_organisation_id, p_gl_code_id, p_from, p_department_id, p_cost_centre_id)` | numeric | The opening balance of one account for a range and filters: the opening column of its trial balance row, without working out the rest of the trial balance. The account enquiry page starts from it. Owners and admins |
| `party_transactions(p_organisation_id, p_party_kind, p_party_id, p_from, p_to, p_limit, p_offset)` | rows | One customer's or supplier's lines on the debtors or creditors control account in a range, as a running balance of what is owed. The first row is the opening balance (first page only), and every row carries the number of lines in all. A page is capped at 2000 lines and the balance runs over the whole range, so a page starts from the right figure. Its sum over all customers is the control account the reconciliation checks. Owners and admins |
| `aged_report(p_organisation_id, p_direction, p_as_of, p_basis)` | rows | The ageing worked out in the database: one row per party with its five bands, its money on account and its total, largest balance first. Reads posted documents with `home_amount_due <> 0` and posted payments with `home_unallocated_amount > 0`, through `private.aged_items`, and bands them with `private.aged_band` (the same bands as `bandOf` in `src/lib/aged.ts`). Anyone in the organisation |
| `aged_lines(p_organisation_id, p_direction, p_party_key, p_as_of, p_basis)` | rows | The documents and unapplied payments behind one party's row, oldest first, with their age and band. The party key is the customer or supplier id, or the party name when a document has neither. Anyone in the organisation |
| `ledger_suspense_lines(p_organisation_id)` | rows | The ledger lines on the suspense account, for review. Owners and admins |
| `save_payment(p_payment jsonb)` | uuid | Inserts or replaces a draft payment and its planned allocations. Security invoker. |
| `post_payment(p_payment_id)` | void | Posts a draft payment and makes its allocations effective. Fails with the documents that no longer have enough open. |
| `void_payment(p_payment_id, p_reason)` | void | Owners and admins. Removes every effective allocation, then voids. |
| `delete_payment(p_payment_id)` | void | Deletes a draft payment. |
| `allocate(p_source jsonb, p_target_header_id, p_amount, p_date default null)`, `allocate_lines(p_source, p_lines)`, `allocate_oldest_first(p_source)` | uuid, integer, integer | Allocate a posted payment or credit note to one document, to several in one step, or oldest due date first. `p_source` is `{paymentId}` or `{creditNoteId}`. |
| `remove_allocation(p_allocation_id, p_reason)` | void | Removes an effective allocation. The reason is required. |
| `replace_pending_allocations(p_payment_id, p_lines)` | void | Used by `save_payment`. Draft payments only. |
| `en16931_document(p_header_id)` | JSON | Business terms for a document the caller can see. Orders raise an error. |
| `en16931_readiness(p_header_id)` | rows of `rule_id`, `severity`, `business_term`, `message` | Gaps. Sales errors block posting. Purchase gaps are warnings, apart from the credit-note preceding invoice. |
| `en16931_source(p_header_id)` | JSON | Source payload used to build the business terms |
| `en16931_amount(p_value)` | text | Two decimal places |
| `en16931_price(p_value)` | text | Four decimal places |
| `store_e_document(p_envelope, p_signature, p_xml)` | uuid | Stores a signed e-document envelope |
| `e_document_xml(p_id)` | text | Stored XML for a document the caller can see |
| `import_e_document(p_id, p_choices jsonb)` | uuid | Turns a valid inbound file into a Purchases draft. Amounts come from the stored semantic JSON. `p_choices` carries `supplierId` and `lines[]` of `lineNumber`, `vatRateId`, `glCodeId`, `departmentId`, and `costCentreId`. `createSupplier` is refused. The VAT rate must be Expense and must match the line's category and percentage. |
| `reject_e_document(p_id, p_reason)` | void | Marks a received document rejected. Owners and admins only. The reason is required. |
| `release_duplicate_e_document(p_id, p_reason)` | void | Moves a duplicate to valid. Owners and admins only. The reason is stored on the event. |
| `set_organisation_secret`, `clear_organisation_secret`, `organisation_secret_status`, `organisation_secret_ciphertext` | | Store and read ciphertext. Status returns the hint, never the value. |
| `record_ai_usage`, `ai_usage_allowance` | | Record one question and count the caller's hourly use and the organisation's monthly use. |

`private` is not on the API. Triggers and policies use it for tenant checks, code normalisation, totals, numbering, audit, VAT breakdown, snapshots, and e-document status changes.

## Database schema

SQL lives in `supabase/migrations` and is applied in filename order. The first file is a baseline, `20261112101106_baseline.sql`, which builds the database as the live project had it on 12 November 2026. It was made from a database whose tables, columns, constraints, indexes, policies, triggers, grants, enums, view and all 113 function bodies had the same fingerprints as the live project. The live project never runs it. It carries the version of the last migration it replaces, which the live project records as applied. The 84 files before it are in `supabase/migrations_archive` for reference. They could not rebuild the database from empty, which is why the baseline exists. New migrations go after the baseline, and after one is applied to the live project its file takes the version the live project recorded. `supabase/config.toml` describes a local Supabase stack built from these files. `scripts/run-sql-tests.sh` runs every file in `supabase/tests` against it, and the `database` job in `.github/workflows/check.yml` does that on every pull request. Two old tests, `en16931_phase4.sql` and `phase3.sql`, were written for an earlier shape of the schema and are listed in the script as stale. Almost every business table has `tenant_id` and `organisation_id`. A trigger checks that the organisation belongs to that tenant and blocks a move to another organisation. Codes are trimmed and uppercased there.

Every migration file with recorded text matches what the database recorded, checked by normalised length and checksum. Where a file once differed (the sales migrations and six older ones) the file was rewritten from the database record, and the database history was not changed. The four e-document migrations of 25 October (`20261025180000` to `20261025183000`) have no recorded text in the database, so they were checked against the live objects instead. All four tables, every column, constraint name, index, policy and trigger, both enums and the dropped `transaction_lines.reference` column match. Twelve of the eighteen functions they create are identical to the live ones. The other six (`e_document_transition_allowed`, `record_e_document_status`, `set_e_document_status`, `store_e_document`, `reject_e_document`, `enforce_e_invoice_totals` and `import_e_document`) were replaced by later recorded migrations (`20261025184000`, `20261106194747`, `20261106195033`, `20261106195054`, `20261106195122`), and each live body equals the latest of those. Check constraint expressions were not compared. The database is the source of truth. The `anon` and `authenticated` roles keep only select, insert, update and delete on tables: `revoke_unused_table_privileges` removed truncate, references and trigger from every table and from the defaults for new ones.

A code is unique inside one organisation. After insert it cannot change (`private.guard_code_unchanged`). Referenced rows use `ON DELETE RESTRICT`. Deleting an organisation cascades the rows that belong only to it. `transaction_headers.tenant_id` and `transaction_lines.tenant_id` are `ON DELETE RESTRICT`, so a tenant with documents cannot be deleted. There is no API for deleting a tenant.

Every business table records `created_at`, `created_by`, `updated_at`, and `updated_by`. `created_at` and `created_by` stay put on update. Selected changes are copied to `audit_log`. An update stores only the columns that changed. Recalculated totals are not logged. Owners and admins can read the log. Nobody can update it through the API.

Blank text is stored as null.

### People and access

| Table | Columns that matter |
| --- | --- |
| `tenants` | `name` (2–80), `slug` unique |
| `organisations` | `tenant_id`, `name`, `slug` unique inside the tenant |
| `profiles` | `id` is the Auth user id, `email` unique ignoring case, `display_name`. A trigger on `auth.users` creates the row. |
| `organisation_access` | `user_id`, `organisation_id`, `role` of `owner`, `admin`, or `member`. One role per user per organisation. |

These four are changed through the functions above, not by open insert and update policies.

### Organisation profile

`organisation_defaults` is one row per organisation, created with the organisation.

| Column | Meaning |
| --- | --- |
| `home_currency_id` | Required. One of the organisation's currencies, always at rate 1. It cannot move once any document exists. |
| Address | `address_line1`–`address_line3` (100), `city` (60), `post_code` (20), `county` (60), `country_code` default `IE`. `EL` is a VAT prefix, not a postal country. |
| `address_needs_review` | Set when a free-text address was split or a VAT number could not be kept. Saving the address clears it. |
| Contact | `contact_name` (200), `contact_email`, `website` (200, no spaces), `phone` (40) |
| Registration | `vat_number` (country prefix plus 2–13 letters or digits), `company_number` (40) |
| `peppol_scheme`, `peppol_id` | Both set or both empty. Unique across every tenant, compared in lower case. Irish VAT electronic addresses use scheme `9935`. |
| Banking | `iban` (ISO 13616), `bic` (8 or 11), `bank_account_name` (100), `banking_details` (1000) |
| `logo_path` | Null, or `{organisation_id}/logo` |
| `lock_date` | Owners and admins. Blocks create, edit, post, void, and delete of a document dated on or before that day. |
| `inbound_invoice_type_id`, `inbound_credit_note_type_id` | Purchases types used when a received e-invoice is imported |

The logo file is an object in `organisation-logos` at `{organisation_id}/logo`: PNG, JPEG, WebP, or GIF, up to 2 MB. Posting copies it to `{organisation_id}/snapshots/{header_id}` before the document is posted.

`currencies`: `code` (read-only after save), `iso_code` linked to `ref_currencies` and unique in the organisation, `name`, `rate`. The rate is how many units of that currency equal one home unit, greater than 0, up to 8 decimal places. The home rate is 1 and cannot move. On a document, home amount = foreign amount ÷ `exchange_rate`.

### Setup lists

`approval_rules` (organisation, a purchase invoice or order type, an amount in the home currency, the role that must approve at or above it, active) is read by members and written by owners and admins. A type that has rules keeps its direction and kind. The header carries `approval_status`, `approval_required_role`, `approval_reason`, `approval_requested_by` and `_at`, `approval_decided_by` and `_at`, `approval_note`, `approval_self` and `approval_hash`, which only the functions above write (`private.guard_approval_columns`). `organisation_defaults` has `price_tolerance_percent` and `price_tolerance_needs_approval`. It also has `approval_emails`. `email_outbox` holds the emails about approvals (organisation, document, recipient address and name, reason `approval requested`, `approved` or `rejected`, subject, text, a link path, status `queued`, `sent` or `failed`, the error). Owners and admins can read it. Nobody writes it directly: `request_approval`, `approve_document` and `reject_document` queue rows through `private.queue_approval_emails`, and `record_email_result` marks them. The server sends each queued row through the adapter in `src/lib/email/` (`deliverQueuedEmails` in `src/lib/email/send.ts`), and a failure marks the row failed without touching the approval.

`suppliers` also holds `iban`, `bic` and `bank_account_name`, tidied and checked by `private.prepare_supplier_bank` the way bank accounts check theirs. `supplier_bank_changes` (organisation, supplier, old and new IBAN, BIC and account name, who and when) is written by a trigger whenever one of the three changes from a value that was already set, and is read by owners and admins only. `organisation_defaults.bank_change_days` (1 to 90, null for off) is the window in which `private.bank_changed_recently(supplier)` says a supplier's details are new.

`payments` carries the same approval columns as a document header (`approval_status`, `approval_required_role`, `approval_reason`, the requester, the decider, `approval_note`, `approval_self` and `approval_hash`), written only by `request_payment_approval`, `approve_payment` and `reject_payment` through the same guard (`private.guard_approval_columns`). The fingerprint (`private.payment_approval_hash`) covers the payment and its pending allocations. `post_payment` calls `private.require_payment_approval`. A rule in `approval_rules` can now be for a payment type of kind `payment`, in either direction. `email_outbox` rows are about a document (`header_id`) or a payment (`payment_id`), never both.

`payment_runs` (organisation, payment type, bank account, currency, payment date, number such as `RUN-0001`, status `draft`, `posted` or `cancelled`, notes, the same approval columns and who posted it) is read by members and written only by the run functions. `payments.payment_run_id` links a draft payment to its run, and `post_payment` refuses a payment in a run unless `post_payment_run` is posting it (the setting `fintran.run_post`). A run has no stored total: it is the sum of its payments, so it cannot go stale. `email_outbox` rows can also be about a run (`run_id`), still exactly one of the three.

`accounting_settings` (one row for each organisation) holds the optional start date of the journal export. The accounts are the system roles on `gl_codes`, and the old mirror columns (receivables, payables, VAT on sales, VAT on purchases, exchange gain or loss, rounding and suspense) were dropped with the trigger that kept them, in `ledger_export_refit`. Owners and admins read and write it, and members cannot read it. The journal export reads the stored ledger entries: `private.export_lines` takes every posted `journal_entries` row up to a date that has no `journal_exports.entry_id` and is dated on or after the start date (a reversal is not held back by it), and returns its `journal_lines` as the CSV lines. It is not callable by users. An entry and its reversal that were both made before either was exported are left out, as a document voided before export always was. Journals are numbered by date, then by kind of source and its number, and a document's lines come before its VAT, rounding and control lines, so a CSV reads as it did before the ledger. A line has the stored account, department, cost centre, currency and the absolute foreign amount, and a reversal line has `Reversal: ` before its description. A manual journal and the opening balance journal are in it, as `manual journal` and `opening balances`. `private.journal_lines`, the earlier second calculation of a journal, is dropped. `public.journal_preview` returns the lines. `public.journal_problems` returns an entry that does not balance, which the database cannot store, so it is empty and is kept for a later check. Both return nothing to anyone who is not an owner or admin. `public.create_journal_batch` takes an advisory lock for the organisation, refuses while there are problems or nothing to export, and writes `journal_batches` (number, up-to date, journal and line counts, totals that must balance), `journal_batch_lines` (the lines as made, so a download is the same later, each with its `entry_id`) and `journal_exports` (one row for each entry exported, unique on organisation and entry, and unique on source and stage). It then moves `organisation_defaults.exported_through` forward to the date the batch covers, or to today when that date is still to come, so a date still to come is not locked. The three tables have no insert, update or delete privilege for any user, and owners and admins can read them. Each stored line records its `source_ref` (`document`, `payment`, `allocation` or `manual`), `source_id` and `stage` (`post` or `reversal`), all required. `public.journal_batch_lines_for` returns a batch's lines for download and writes an audit record. Creating a batch is audited by trigger.

Each list is scoped by `(organisation_id, code)`. `code` matches `^[A-Z0-9][A-Z0-9.-]*$` after the triggers run. Products may be 30 characters. Other codes may be 20. Description is 1–200.

| Table | Extra columns |
| --- | --- |
| `gl_codes` | `account_type`: Fixed Asset, Current Liability, Current Asset, Income, Expense. A product purchase GL must be Expense. A product sales GL must be Income. The type cannot change while a product still uses that role. |
| `departments`, `cost_centres` | Code and description. Both are optional on a line. |
| `vat_rates` | `rate` 0–100 with two decimals, `vat_type` Sales or Expense, `vat_category`, and `exemption_code` / `exemption_reason` when the category requires them. A category on a posted or void line cannot change. |
| `products` | `purchase_price`, `sales_price` (4 decimals), purchase and sales GL and VAT, `unit_code` default `C62` |
| `customers`, `suppliers` | Same party shape: `name`, required `currency_id`, phone, email, website, structured address, VAT, company number, Peppol ID unique per organisation, `contact_details` (500), `notes` (4000), `payment_terms_days` 0–365. Customers also have `default_buyer_reference` (100). |
| `transaction_types` | `type` Sales or Purchases, `document_kind` invoice, credit_note, or order, `last_reference`, `numbering` (type `numbering_rule`) `on_insert` or `on_post`, `reference_prefix` (10), `reference_padding` 0–10, `flex1_label`–`flex5_label` (80). The kind cannot change after a document exists. Sales types number on post. |

`last_reference` only moves forward, by one, and only when a number is issued. Deleting a draft does not return the number. The printed number is the prefix plus the reference padded with zeros, stored on the document, and kept if the prefix later changes.

### Documents

`transaction_headers` is one document. `transaction_lines` are its lines. `transaction_vat_breakdown` is one row per VAT category and rate.

A purchase requires a supplier and cannot name a customer. A sale requires a customer and cannot name a supplier. The document currency is the party's currency. The exchange rate is read-only in the form when that currency is the home currency.

| Header column | Meaning |
| --- | --- |
| `transaction_type_id` | Fixed after insert |
| `reference` | Issued from `last_reference`. Unique per organisation and type. |
| `document_number` | Printed number, set when the reference is issued |
| `transaction_date` | Required |
| `due_date`, `supply_date` | Optional |
| `supplier_id`, `customer_id`, `party_name` | Party, and the name stored on the document |
| `supplier_reference` | Supplier invoice number. Purchases only. Unique per supplier ignoring case, unless the earlier document is void. |
| `currency_id`, `exchange_rate` | Party currency and the rate for this document |
| `order_number` | 40 |
| `preceding_header_id`, `preceding_reference`, `preceding_date` | Credit note's invoice. Posting requires the reference. A linked invoice must share the currency, and posted credits cannot exceed its total. |
| `buyer_reference`, `contract_reference`, `payment_terms` | BT-10, BT-12, BT-20 |
| `invoice_period_start`, `invoice_period_end` | Both set or both empty. End is not before start. |
| `payment_means_code` | UNCL4461. A sales post with an IBAN and a blank means becomes `58` (SEPA). Purchases stay unset. |
| Amounts | `foreign_nett_amount`, `foreign_vat_amount`, `foreign_total_amount`, `rounding_amount`, `amount_due`, and the three `home_*` amounts. Money is `numeric(18,2)`. Prices and quantities stay at 4 decimals. |
| `paid_amount`, `amount_due`, `home_amount_due` | Calculated by `private.refresh_settlement` from effective allocations. Nobody edits them |
| `status` | `draft`, `posted`, or `void` |
| `posted_at`, `posted_by`, `voided_at`, `voided_by`, `void_reason` | Set by `post_document` and `void_document` |
| `issuer_snapshot`, `party_snapshot` | Copies taken at posting, including address, Peppol, VAT, company number, and, for the issuer, bank details |
| `flex1`–`flex5` | Shown when that type has a label. 200 characters. |
| `contact_details`, `notes` | 500 and 4000 |

A draft can be edited and deleted. Posting needs at least one line. Purchases are numbered when the draft is saved. Sales drafts have no number until post, and a failed sales post does not consume a number. A void document cannot be changed or deleted.

| Line column | Meaning |
| --- | --- |
| `line_number` | From 1, unique on the header |
| `product_id` | Optional. Copies price, unit, GL, and VAT, which the line may then change. |
| `description` | Required, 1–200 |
| `unit_code` | Default `C62` |
| `line_note` | 400 |
| `seller_item_id` | 60. Purchases only. |
| `gl_code_id`, `department_id`, `cost_centre_id` | Optional. A sales post requires an Income GL on every line. |
| `vat_rate_id` | Expense on a purchase, Sales on a sale. Null means category `O` and VAT 0. |
| `quantity`, `price`, `discount_amount` | Quantity above 0. Discount not above quantity × price. |
| `nett_amount`, `vat_amount` | Written by trigger. Document VAT is the breakdown, not the sum of line VAT. |
| `vat_percentage`, category, exemption | Copied from the VAT code when the line is saved |

`transaction_forms` is one JSON layout per organisation and transaction type, at most 8000 characters. `pageSize` is `A4`, `A5`, `Letter`, or `Legal`. The JSON chooses the title and which organisation, party, header, and line fields appear. A sales form must show the organisation name, address, and VAT number, the customer name and address, the document number and date, the line description, quantity, price, tax, and amount, and the VAT summary. A sales credit note must also show the preceding invoice. The standard layout meets those rules. Print opens the browser dialog. PDF downloads the same page.

### Shared code lists

EN 16931 lists are shared by every organisation. Any signed-in user can read them. The API grants no insert, update, or delete. The seed is Peppol BIS Billing 3.0.21, May 2026, code lists dated 2026-03-06.

| Table | Contents |
| --- | --- |
| `ref_countries` | ISO 3166-1 alpha-2, plus `EL` as a VAT prefix only |
| `ref_currencies` | ISO 4217 with `minor_units` |
| `ref_units` | UN/ECE Recommendation 20, revision 11e |
| `ref_vat_categories` | UNCL5305 OpenPEPPOL subset |
| `ref_vatex` | CEF exemption reasons |
| `ref_payment_means` | UNCL4461 |
| `ref_eas` | Peppol electronic address schemes |

The short unit list on the form is `C62`, `H87`, `HUR`, `DAY`, `MON`, `KGM`, `LTR`, `MTR`, `MTK`, `KMT`, `SET`, and `XBX`. The short payment-means list is `30`, `31`, `42`, `48`, `49`, `58`, and `59`.

### E-documents

Ordinary inserts are not granted. Status changes go through `store_e_document`, validation, `import_e_document`, and `reject_e_document`.

`e_documents` holds the record. `e_document_contents` holds the XML, one row per document. `e_document_validation_results` holds Schematron findings (`layer` `xsd`, `en16931`, `peppol`, or `national`; `severity` `fatal` or `warning`). `e_document_events` is the status history and is frozen after insert.

| `e_documents` column | Meaning |
| --- | --- |
| `direction` | `outbound` or `inbound` |
| `status` | `generated`, `received`, `invalid`, `valid`, `duplicate`, `imported`, `rejected` |
| `source` | `generated` or `manual_upload` |
| `ubl_root` | `Invoice` or `CreditNote` |
| `header_id` | Linked Qula Plus document. One valid outbound file per header. One imported inbound file per header. |
| `duplicate_of` | An earlier inbound file with the same document kind, number, and seller. An identical file is not stored again; its existing id is returned. |
| `sha256` | 64 hex characters. Unique per organisation and direction. |
| `byte_size` | 1 to 4 MiB |
| Party and totals | Sender and receiver scheme and id, document number, issue date, currency, total, amount due, seller and buyer name and VAT |
| `semantic` | EN 16931 JSON used for import and for the posted-total check |
| `validator_version`, `rules_version`, `validated_at` | Set together when validation has run |
| `rejection_reason` | Required when status is `rejected` |

UBL 2.1 XSD runs first. A fatal XSD error is stored with layer `xsd` and Schematron does not run. Otherwise CEN EN 16931 Schematron runs, then Peppol BIS Billing 3.0.21 Schematron. A file is still refused when it has a `DOCTYPE`, an external entity, a CII root, or a root that is not a UBL 2.1 Invoice or CreditNote.

Posting an imported draft is refused when its nett, VAT, or total differs from `semantic` `BG-22` `BT-109`, `BT-110`, and `BT-112`.

### Secrets, Ask Qula, and Access Point

`organisation_secrets` stores AES-256-GCM ciphertext for `ai_api_key`, `ap_api_key`, and `ap_webhook_secret`. The API cannot select the table. `organisation_secret_status` returns the kind, hint, and who changed it. `ai_providers` and `access_point_providers` are read-only reference rows. `ai_settings` and `access_point_settings` are one row per organisation. Members can read them. Owners and admins can change them. `ai_usage` records who asked, when, the provider, the model, token counts, tool-call count, and the outcome. It does not store the question or the answer. `ai_feedback` holds thumbs up and down, with the question and answer only when `ai_settings.log_answers` is on. `ai_actions` records each action a person confirmed. Owners and admins can read both, and nobody can write them except through `record_ai_feedback` and `record_ai_action`.

### General ledger tables

`journal_entries` and `journal_lines` hold the ledger: one balanced posting and its debits and credits. `ledger_counters` holds the last entry number of each organisation and is written only by `private.next_entry_number`. None of them can be written through the API, and posted rows are immutable. The posting triggers `zz_ledger_post` on `transaction_headers`, `payments` and `allocations` write them. `journal_exports.entry_id` links an earlier journal export row to its entry. Owners and admins read them. `gl_codes` also has `system_role`, `active`, `external_code`, `external_name` and `report_group`. `organisation_defaults` also has `ledger_mode`, `ledger_start_date`, `lock_exported` and `exported_through`. The rules are in CORE.md, "General ledger foundation".

### Audit

`audit_log`: `table_name`, `row_id`, `action`, `old_values`, `new_values`, `changed_at`, `changed_by`, `tenant_id`, `organisation_id`. It covers organisation defaults, access, suppliers, customers, VAT rates, GL codes, currencies, transaction types, document headers, Ask Qula settings, Access Point settings, and secret changes. A secret change records the kind and hint, never the value.

## Who can do what

| Action | Member | Admin | Owner |
| --- | --- | --- | --- |
| Read the open organisation | yes | yes | yes |
| Customers, suppliers, and drafts | create, edit, delete | yes | yes |
| Post a document | yes | yes | yes |
| Enter, save, post and delete a payment, and allocate it | yes | yes | yes |
| Remove an allocation | yes | yes | yes |
| Void a payment | no | yes | yes |
| Apply a posted credit note to an invoice | yes | yes | yes |
| Create the standard payment types | no | yes | yes |
| Void a posted purchase | no | yes | yes |
| Raise a credit note from a posted sale | yes | yes | yes |
| Setup lists, forms, defaults, logo, lock date | read | change | change |
| Grant and revoke members | no | yes | yes |
| Grant owners and admins, create an organisation | no | no | yes |
| Download EN 16931 JSON | no | yes | yes |
| Read the audit log | no | yes | yes |
| Delete an organisation with no documents | no | no | yes, unless it is the last in the tenant |
| Upload a received e-document | yes | yes | yes |
| Import a valid e-document | yes | yes | yes |
| Create a supplier from an e-document | yes | yes | yes |
| Reject a received e-document | no | yes | yes |
| Release a duplicate | no | yes | yes |
| Regenerate an outbound e-document | yes | yes | yes |
| Use Ask Qula | yes | yes | yes |
| Ask Qula and Access Point settings, secrets and usage | no | yes | yes |

Select on a business table uses `private.is_org_member(organisation_id)`.

## Testing and CI

Five checks run in `.github/workflows/check.yml` on every pull request and on every push to a `claude/` branch. A newer push to the same branch replaces the run in progress.

| Check | Command | What it proves |
| --- | --- | --- |
| Documents | `npm run check:docs` | `CORE.md`, `TECHNICAL.md` and the reference still match the code. `scripts/check-docs.mjs` fails when a document names a file, migration, server action, database function or table that is gone, when a server action, public function or table is not described, when the form designer's field lists in `CORE.md` differ from the code, or when the flows table differs from the numbered flows in `e2e/`. It checks names, not sentences |
| Unit tests | `npm test` | Pure code: spreadsheet safety, Ask Qula actions and its scripted mock provider, order progress, follow-on actions, e-invoice parsing and the golden order reference files. A new test file is added to the `test` script in `package.json`. |
| Types | `npm run db:types` | `database.types.ts` has every table and every column the migrations create, and no others. To fix it, regenerate the types from the project and replace the file. |
| SQL tests | `scripts/run-sql-tests.sh` | The database rules, on a local Supabase stack built from `supabase/migrations`. Each test raises on a broken rule and rolls back. `concurrency/last_unit.sh` and `concurrency/last_amount.sh` use two sessions and commit a small tenant: the first for the last unit of an order, the second for two payments allocating the last 100.00 of an invoice at once, where one succeeds, one is refused and neither deadlocks. The payment tests are `payments.sql`, `allocations.sql`, `payment_functions.sql` and `migrate_paid_amounts.sql`, which runs the migration file itself. `type_codes.sql` runs the two migrations that rename transaction types to three-character codes against types made under the old codes, including a custom type that must be left alone, a code already taken, a chosen prefix, and a hidden system type. Run them on a clean database, because the end-to-end seed uses a Peppol ID that some tests also use. |
| End to end | `npm run e2e` | Forty flows in Chromium against the built app and a seeded local stack, and a smoke check that every main page loads for the owner, admin and member without console errors. |

The Supabase CLI is pinned in the workflow, because "latest" asks the GitHub API which release that is and a run that hits its rate limit fails before any of our code runs. Move the pin up on purpose, in a pull request of its own.

### End-to-end tests

`npm run e2e:seed` signs up three people through the sign-up API (`owner@qula.test`, `admin@qula.test` and `member@qula.test`, in `e2e/people.ts`) and runs `supabase/seed/e2e.sql`. That makes one tenant with two organisations, the setup lists, a Purchases and a Sales type for each kind of document, two customers, two suppliers, and Ask Qula on the mock provider with actions switched on. It refuses to run against anything that is not a local stack. Nothing in the tests calls a real AI or Access Point service. The mock AI provider in `src/lib/ai/mock.ts` follows a fixed script: a question about drafts looks them up, and a request to post proposes posting the first draft found. The lookup, the cards, the proposal and its single-use token are the real code.

The flows run one at a time, in file order, on one database, and each signs in through the real sign-in page. Flow 6 uses the e-invoice that flow 5 imports, and flows 13 to 19 use the bank account and payment types flow 12 sets up, so they are skipped if it fails.

| Flow | What it proves |
| --- | --- |
| 1 | A sales order is activated, invoiced in two parts and closes by itself. |
| 2 | One invoice from two orders, and each order shows its own Invoiced and Left. |
| 3 | Requisition to purchase order to invoice, and voiding the invoice reopens the order. |
| 4 | A credit note marked Return to order gives the quantity back and reopens the order. |
| 5 | A received e-invoice from a new supplier is uploaded, the supplier is created in the pop-up, and it is imported and posted. |
| 6 | The same file again adds nothing, a different file with the same number is a duplicate, and an admin releases it. |
| 7 | Ask Qula answers with a card, and a proposed post is confirmed once and refused the second time. |
| 8 | A member sees no Void, Reject or settings, and the database refuses the same calls made directly. |
| 9 | A grid with a formula-like party name exports it as plain text. |
| 10 | Print and PDF of a posted invoice keep the address it was posted with. |
| 11 | An owner sets up bank accounts, a member can only read them, and the database refuses a direct write. |
| 12 | The standard payment types are offered once, a receipt is recorded from a posted invoice, and the invoice shows paid. |
| 13 | One receipt pays two invoices with Allocate oldest first. |
| 14 | A credit note's balance is applied to a second invoice. |
| 15 | A customer is refunded the unallocated balance of a credit note. |
| 16 | An allocation on a posted receipt is removed with a reason and the money goes to another invoice. |
| 17 | A double tap on an open invoice allocates what is open on it, is refused when it does not fit, and fills in a blank amount. |
| 18 | A supplier payment for three invoices prints a remittance advice listing all three, a draft prints with DRAFT and a void payment with VOID. |
| 19 | The form of a payment type is designed (new title, one column off, required fields locked), the payment prints from it, and Standard brings the original back. |
| 20 | An owner sets a rule, a member's invoice over it has no Post, the member requests approval, an admin approves, and the member posts it. |
| 21 | Editing an approved invoice cancels the approval. |
| 22 | An admin refuses with a reason, the member sees it, changes the invoice and asks again. |
| 23 | An invoice raised from an order and priced over the tolerance needs approval and marks the line, and one within it does not. |
| 24 | Ask Qula gives a card with the reason and no Confirm button for a draft that needs approval. |
| 25 | With no rule, a member posts a large purchase invoice as before. It runs first in its file, before a rule exists. |
| 26 | A request emails each approver and not the requester, a decision emails the requester, and the mock adapter marks each sent. |
| 27 | A posted purchase invoice is on aged creditors under its supplier with its document listed, is not on aged debtors, a bad date is ignored, and a member can open the report. It is in `e2e/z-aged.spec.ts`. |
| 28 | An owner sets a payment rule, a member's payment over it has no Post, the member requests approval, an admin approves, and the member posts it. |
| 29 | The person who asked can never approve, even with a high enough role, and another person with the role can. |
| 30 | Changing a requested payment cancels the request. |
| 31 | A changed supplier IBAN holds a small payment to that supplier, and a supplier with no change is not held. |
| 32 | A payment run of two suppliers is made, approved by an admin who did not ask, posted, and every payment is posted. |
| 33 | A payment in a run cannot be posted alone, and taking a supplier out of an approved run cancels the approval. |
| 34 | A payment request emails each approver and not the requester, a decision emails the requester, and a run request emails its approvers. |
| 35 | An owner sets the accounting accounts as system roles on GL codes. Every bank account already has a GL code, so the preview has no problems. |
| 36 | A purchase invoice and a supplier payment are previewed as balanced journals, exported as a batch and downloaded as a CSV. A description that starts with `=` is made safe, and no line is on the suspense account, because the import and the document both need a GL code on every line. |
| 37 | Running the export again finds nothing. Voiding the exported payment and invoice puts their reversals in the next batch, and the first batch is unchanged. |
| 38 | A member sees neither the Accounting nor the Journal export tile, is sent back to Admin, and is refused when calling the database directly. |
| 39 | Back returns to where the person came from (Suppliers back to Customers, a report back to Reports in one step however the filter was changed), and goes to the screen's parent when it was opened by its address. |
| 40 | Ask Qula, Access Point and Accounting are tabs of the organisation edit. A save is for the organisation being edited, not only the one the person works in, and a member gets no tabs. |
| 41 | An owner opens General Ledger from Reports, sees the earlier postings, filters them to documents and opens one whose debits equal its credits. A member has no General Ledger tile, no Journals tile under Transactions and no Trial balance tile under Reports, and the addresses send them back. |
| 42 | An owner finds Journals under the GL Journals heading of Transactions, posts a manual journal (it cannot be posted while out of balance), reverses it, and saves a draft, opens it again and deletes it. The reversal is in the Ledger. |
| 43 | The trial balance, opened from Reports, agrees and says the ledger reconciles, and an account's enquiry ends on the closing balance the trial balance shows. |
| 44 | A posted document has a Ledger tab for an owner listing its entry, and a member does not get the tab. |
| 45 | The GL code screen shows the system role, the control account note, Active and the external fields. The organisation shows its ledger mode, only an owner can switch it, and the switch waits for a reason. |
| 46 | The account enquiry shows a supplier's postings with a closing balance and a balance brought forward from a chosen date, lists only what is outstanding when asked, and a member is sent home. |

Flow 39 is in `e2e/navigation.spec.ts` and needs no data. Flows 41 to 45 are in `e2e/zzz-ledger.spec.ts`, which runs after the journal export flows. Flows 35 to 38 are in `e2e/zz-journal.spec.ts`, which runs last: the first batch holds everything posted before it. Flows 28 to 34 are in `e2e/z-payment-approvals.spec.ts`, which runs after the payment flows (it pays from their bank account and payment types) and removes its rule at the end. Flows 20 to 26 are in `e2e/z-approvals.spec.ts`, named to run after every other file because they leave a rule and many Vodafone documents behind (the last flow removes the rule and the tolerance). The helpers are `e2e/documents.ts` (open a list, fill a document, press a button, read a row), `e2e/api.ts` (call the API as a test person, to check what the screens hide) and `e2e/upload.ts` (upload an e-invoice and fail with the server's own message). The test files are in `e2e/files`.

To run them locally, start the stack with `supabase start -x studio,imgproxy,edge-runtime,logflare,vector,realtime` and set the variables below. Then run:

```bash
npm run e2e:seed
npm run build
npm run e2e
```

The variables are `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `DATABASE_URL` for the local stack, plus `EINVOICE_HMAC_KEY`, `EINVOICE_HMAC_KEY_ID`, `QULA_SECRETS_KEYS` and `QULA_SECRETS_KEY_ID` with throwaway values.

When a flow fails, CI uploads the trace, a screenshot and a video as the `e2e-failures` artifact. The log shows what was slow, failed or still waiting when the flow stopped, the end of the page snapshot (where the open dialog and its buttons are), the app's own output, and the last lines from the local database, API and sign-in containers.

## Environment

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser and server session key |
| `EINVOICE_HMAC_KEY` | Same secret as Vault `einvoice_hmac_k1` |
| `EINVOICE_HMAC_KEY_ID` | `k1` until the key is rotated |
| `QULA_SECRETS_KEYS` | JSON object of key id to a base64 32-byte AES key. Values are not committed. |
| `QULA_SECRETS_KEY_ID` | The current key id in that object |

To rotate the signing key, add Vault `einvoice_hmac_k2`, point the host at `k2`, and remove `k1` after a day. The key is not stored in the repository.

Local run:

```bash
npm install
cp .env.example .env.local
npm run dev -- --port 43123
```

Open `http://localhost:43123`.
