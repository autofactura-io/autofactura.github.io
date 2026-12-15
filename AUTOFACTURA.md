# Autofactura portal changes

## Startup and shared dependencies

The login renders outside the authenticated shell. Autofactura mounts the
shell after authorization and uses the session state to return to the access
screen after logout. The shared Widgets shell supplies sitemap behavior and
the date range component comes from `widgets/daterange.xhtml`.

| Dependency | Update branch | Pinned revision |
| --- | --- | --- |
| XOver | `v20260707` | `fe20c77` |
| Widgets | `v20260805` | `11a559e` |

Run `git ls-tree HEAD xover widgets` to see the actual pins. The branches
in `.gitmodules` guide remote updates. A recursive checkout uses the pins.
Development IIS serves both paths through virtual directories. Verify each
served revision independently before testing the portal.

Autofactura overrides the Widgets `login:card-form` template to submit
through `iniciarSesionAutofactura`. Verify this handler after changing the
Widgets revision. Test both a fresh login and a return from logout.

## Registration on development IIS

The registration pilot is maintained separately from this checkout.
The IMCUFIDEM entry point redirects to `/registro/?cliente=IMCUFIDEM`.
Registration reads the tax certificate PDF in the browser. The optional
CSD pilot uses a server-side sandbox configuration and a one-time session.
Keep the pilot configuration, private keys, passwords and customer files
outside Git. Review the pilot account and internal endpoint in the ASP
files before distribution.

## Global Invoice

Global Invoice collects every ticket for the selected calendar month and tenant
in `#facturas-global-vista`. The portal validates each response's period, count
and ticket IDs before presenting the month. `#tickets-global-mes` uses
`autofactura.portalTicketsMes` to return amounts and payments. Opening a
folio resolves its XML comment through `#ticket-global-detalle` and merges
the line items into the existing ticket. Product searches fetch details for
candidate tickets. Pre-invoicing and issuance fetch the selected tickets'
details before computing invoice concepts.

Historical months are available for consultation. Global issuance uses the
current calendar month in Mexico City and validates the selected tickets'
source dates on the server. The individual client view continues to use
`#facturas` and the paged `autofactura.portalTickets` contract.

The Client filter lists authorized clients and updates the available
branches. The panel groups client and ticket filters. The Apply button
commits pending edits after three idle seconds. Pointer movement resets
the countdown. Enter applies immediately, and both the click and automatic
paths use the same button feedback.

A ticket's folio opens its complete detail, including products, payment
methods and amounts. The modal keeps its title, close button and totals
visible while the body scrolls. Selection lives in the XML store, including
selected records from other pages. The pre-invoice reads that selection.
The folio view in the Concentrator also exposes selection and pre-invoice
actions.

## Monthly sales

The report XML supplies the available months in `periodos`. Use the
server's default period on entry and preserve an explicit selection.
Check the month list after a year boundary or a change of branch.

Sales opens with a monthly summary. Expanding a day loads the requested
page from `#ventas-dia-tickets` or `#ventas-dia-historica`. The URL in the
day's XML comment includes the active filters and page headers. The store
retains loaded pages while that month's query is active.

### Reconciliation

The daily comparison uses saved reference amounts. A question mark opens
the pending values for review. For an authorized account, confirm one
amount or all remaining amounts. Check the server response before
refreshing the report. Verify that existing spreadsheet references remain
unchanged and that read-only users can only inspect the proposed amounts.

## CFDI Mass Download

The consulted-date range uses the shared date widget with Flatpickr enabled.
Date range and the report's other filters are applied through the report
action. The report opens invoices through the CFDI viewer and displays
human-readable SAT status labels.

## Previous verification of the paged Global Invoice view

Opened Factura Global with the versions pinned at the time, confirmed
that the shared menu opens and displays its entries, and opened and closed a
ticket with the totals footer visible. Navigated to page 2 and back to page 1,
checking that both pages reported the same server total.

## Monthly sales and loading indicators

Selecting an uncached month marks it as current and shows a table
skeleton and the “Cargando mes…” toast. The spinner-free footer stays
available. Selecting a month already loaded with the same report
filters and access profile restores it from memory. The latest
selection controls the screen if an earlier response arrives later.
Use the Sales refresh control or the filter form to query fresh data.

Daily detail uses XOver XML continuations with an inline indicator and
the “Consultando día…” toast. The portal loads `loading.js` during startup
and configures the stylesheet on its script element. The widget attaches
to the seed request's XOver trackers after 150 ms. The `loading-icon`
metadata supplies the centered logo.
