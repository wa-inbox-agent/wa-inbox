# Original platform readiness checkpoint

22 November 2026, Riyadh. This is a local preparation checkpoint, not a statement that the live products are ready to sell. No live deployment/reset, merchant installation, real messages, real customer data or spending was done in this continuation.

## Prepared and preserved

- Sale security backport plus provisional Zid field normalization and synthetic replay. The candidate retains annual licences and manual customer-service payment, employee scoping, strict signature checks and secret redaction. Local tests pass. It has no ecommerce send transport or completed provider OAuth lifecycle.
- Owner console has a local SQLite backend, fixture owner login, session/CSRF/revision checks, reviewed demo issuance, renewal history and reviewed restore. Synthetic signatures are deliberately invalid for real customers. This is not an approved production owner system.
- Chamber employee OTP is an isolated preparation only. Live login remains unchanged. It is separate from the sale system and does not select Academy or any other sender.

## What genuinely requires the user's choice or authority

1. Real-store acceptance: choose a test merchant/store and authorize a narrowly scoped installation or provider subscription, handling of its sample deliveries and eventual removal. No merchant data collection or install is currently active. Recommend one test store per provider, with sending disabled.
2. Actual ecommerce follow-up: choose the intended WhatsApp sender and the messages/recipients or an explicit communication grant, confirm opt-in evidence and the allowed test cost. Approved templates/window checks and verified event meaning remain prerequisites. Current previews are not sending.
3. Owner replacement: agree who can access the owner console and approve use/migration of existing customer/licence records and signing-key custody before any real issuance. Keep the existing issuer until the replacement is accepted. Annual terms and customer-service payment are already settled, not questions to ask again.
4. Chamber OTP activation, separate from these product changes: select sender, approved authentication template, real employee enrollment/recovery procedure and authorized real-code test with cost/recipient limits. The live login must not change merely because preparation is complete.
5. Deployment: review a concrete migration/backup/rollback plan and its cost before approving it. No remaining work here permits another reset or deployment. Infrastructure stays last.

## Evidence or engineering work that is ours, not a user decision

- Zid event names and created/completed/payment meanings were checked directly at https://docs.zid.sa/webhooks . The fetched detailed schema pages exposed notes/titles only, not field tables. Detailed fields were taken from an independent reference claiming schema derivation, so field normalization remains provisional. Recover the official schema or compare authorized merchant fixtures before claiming acceptance. Do not ask the user to decide API semantics.
- The independent field-shape references are preserved with their exact sources in the package. Real-store acceptance has not occurred. Integer order store_id versus UUID cart store_id is not a reason to call merchant binding verified. Require a verified binding strategy before production.
- Payment state and fulfillment are separate facts. The current preview record uses one status and is not a complete event-sourced state model. Unpaid/refund updates now suppress older paid/fulfilled previews via payment-review; ordering, cancellations, independent status axes and provider lifecycle acceptance still need full production review.
- Salla status/payment mapping is incomplete, and Shopify cart/checkout observations do not prove abandonment. Establish a supported abandonment source/policy before choosing timing. A timeout is not already approved or proven correct.
- OAuth, token rotation/revocation, provider app distribution/scopes and protected-customer-data access remain unfinished engineering/provider acceptance, not something a synthetic replay tool proves.
- Owner production authentication, HTTPS/Secure cookies, backup restore drills and signing-key adapter need independent review. A hash chain is corruption detection, not protection against a database administrator. The fixture account is not suitable for production.
- Sale strict signature defaults intentionally stop unconfigured ingress. A deployment must provision and validate the correct App Secret before enabling strict behavior without interrupting service. Do not substitute an access token or Verify Token. Chamber's existing App Secret user wait is owned separately by main; no new status check was performed in this continuation.

## Synthetic replay boundary

The final tool accepts explicitly marked synthetic fixtures only. No listen/capture mode, no real credentials, no saved authorization headers, no non-loopback request and no sending. It produces SYNTHETIC_CHECKS_PASS only for expected HTTP status/record counts. That is not provider authenticity, complete schema validation or merchant acceptance. Earlier capture-capable variants are superseded and must not be used with real data or secrets.

## Design handoff

The design owner is changing separate copies. Latest Chamber/sale/owner source bundles and a safe sale loopback runner have been transferred through main. UI changes must preserve endpoint contracts, scoped data, preview labels, annual terms and help links. No further visual edits in the backend workstream. Later backend corrections must be applied as targeted file changes, never replacing the designer's whole tree.
