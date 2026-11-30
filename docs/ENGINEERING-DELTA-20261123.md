# Sale readiness delta, 23 November 2026

Local isolated branch, not deployed. Reviewed seven UI files unchanged. No live database, credentials, merchant data, sends, installations or spend.

## Added engineering

`ecommerce-state.js` keeps independent payment, fulfillment, cancellation and review facts in a new additive `ecom_order_state` table. Existing order status is conservatively projected on first subsequent delivery. Cancellation and payment review are sticky: later-arriving paid/fulfilled notifications cannot silently clear them. Sparse events retain prior facts. This improves replay safety without pretending receipt order is provider chronology. The API status projection remains compatible with the existing UI, and commerce remains preview-only with no send endpoint. Deleting a local connector also deletes its local projection. Superseded in part by SALLA-LIFECYCLE-DELTA.md: Salla/Shopify authenticated local revocation now exists, actual token lifecycle acceptance remains incomplete.

No authoritative event-time or sequence mapping was invented. A legitimate later payment correction cannot automatically clear review until a verified provider-specific ordering/reconciliation policy exists. Official Zid and Salla field schemas were subsequently recovered, see SALLA-LIFECYCLE-DELTA.md. Merchant acceptance and unresolved identity/timezone/payment semantics remain separate. Fulfillment and payment facts are kept separately; a fulfilled label does not establish paid status. Preview must never be treated as permission to send.

`migration-drill.py` rehearses SQLite backup/restore on an explicitly synthetic checkpointed snapshot only. It opens the source read-only, validates integrity/schema, copies through SQLite's backup API to temporary storage, restores and compares logical row digests/counts, reports unscoped active staff and messages lacking registered number, verifies source bytes unchanged, then deletes temporary copies. Output omits row contents and credentials. It does NOT run application schema migrations or write a live database; it is a backup/restore and baseline rehearsal, not a completed production migration.

## New evidence

- 19 conservative independent-axis/out-of-order assertions.
- 43 Zid HTTP assertions, including review followed by a late paid notification and cancellation followed by late fulfillment.
- 5 offline backup/restore tests: source unchanged, no secret rows in report, warnings, missing schema, corrupt database and uncheckpointed WAL refusal.
- Existing isolated privacy/licensing, webhook, ecommerce integration and synthetic replay suites remain prerequisites.

## Acceptance contract, still incomplete

For each provider, acceptance needs source-grounded topic and field mapping, verified merchant/store binding, app permissions, install/revocation/token lifecycle, duplicate identity and retry behavior, event ordering plus reconciliation, cancellation/refund semantics, retention/deletion review, opt-in evidence and template/window policy. Synthetic fixtures prove none of the provider provenance or permissions. The local projection never substitutes for these checks.

Before a real release, a fresh authorized baseline must be captured and a version-specific app migration rehearsed against an authorized copy, including licence keys, store bindings, employee roles, per-number contacts/exports, campaigns, message identifiers and duplicate state. No reset or overwrite is implied. The existing live sale persistence limitation remains unresolved; do not deploy assuming storage is durable. Infrastructure remains last.
