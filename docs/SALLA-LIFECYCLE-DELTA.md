# Supersession note

Refresh lease behavior in this historical v4 note is superseded by DURABLE-OPERATIONS-V6.md. V6 never recycles a sent/uncertain lease automatically and uses one operation lane for authorization and refresh.

# Salla mapping and provider lifecycle delta, 23 November 2026

Isolated engineering only, no live implementation, install, OAuth exchange, actual tokens, messages, deployment or spend. Apply only against the matching reviewed/readiness branch. UI files stay byte-identical.

## Salla mapper repair

Owning sources: https://docs.salla.dev/webhook-events/carts and https://docs.salla.dev/webhook-events/orders . The latter's embedded official schema definitions include Orders Webhook Events Model and Orders Status Updated Webhook Events Model.

- Added abandoned.cart.purchased; suppress recovery terminally after purchased, including later cart arrivals.
- Status wrapper uses data.order.id, never the status identifier data.id. Missing nested order is ledgered without inventing a record.
- Orders use amounts.total.amount/currency and currency, rather than cart total fields. Customer first_name/last_name and separate mobile_code are handled when present, without assuming a country.
- order.payment.updated and order.refunded become payment-review, not paid. order.cancelled becomes cancelled. A completed status, payment method or is_pending_payment=false is never paid proof. No automatic recovery of review/cancellation from late events.
- No guessed Salla fulfillment state or payment reconciliation rule added. Merchant and event envelope checks/signature authentication retained.

## Local lifecycle implementation

Official lifecycle names: Salla app.uninstalled, Zid app.market.application.uninstall, Shopify app/uninstalled. Only Salla and Shopify uninstall topics are wired into the existing authenticated commerce ingress. They now mark a local installation inactive, erase synthetic credential reference metadata and refresh locks/pending state, and prevent subsequent event processing even if legacy environment binding remains. Salla merchant envelope and Shopify shop/topic headers are checked before revocation. Zid application uninstall is NOT wired: the Basic authentication source describes webhook subscriptions, not proof that app-level uninstall uses that mechanism or payload shape. Unsupported lifecycle deliveries are rejected without state change. The numeric/UUID identity bridge also remains unresolved. No remote unsubscribe, provider token revoke call or retention deletion is performed. Lifecycle state is deliberately retained on local connector deletion to avoid silent reactivation; a future reinstall flow needs independently verified generation/binding and reviewed retention policy.

ProviderLifecycle implements SQLite session-bound single-use expiring OAuth state, immutable provider/store binding, synthetic metadata-only credentials, serialized refresh lease and generation CAS, revocation that defeats in-flight refresh, and explicit missing/pending-scope states. No network adapter, OAuth endpoint, credential callback or refresh scheduler is mounted. Real tokens cannot be stored by this implementation, only a synthetic: reference. Therefore this is a testable lifecycle core, not complete OAuth. An application cannot become operational by feeding it secrets.

Authenticated Salla/Shopify uninstall retries are acknowledged without mutating the revoked generation. Other event processing stays disabled. Invalid signatures and foreign stores remain rejected even after revocation. Pending OAuth state cleanup and abandoned-flow UI are absent. Token metadata is synthetic only; actual secure storage, refresh exchange, scopes/app-mode/provider acceptance are unfinished. No real merchant or provider uninstall/reinstall was tested.

## Evidence

30 Salla HTTP checks: mapping, conversion/order suppression, envelope/tenant rejection, authenticated uninstall and post-revoke refusal. 53 lifecycle checks: state binding/replay/expiry, immutable identity, serialized refresh, stale/in-flight refresh rejection after revoke, scope-pending no-retry, reconstructing service from SQLite. Existing 43 Zid,39 ecommerce HTTP,19 order-state,10 synthetic replay and inherited privacy/signature/config suites remain local only. No production/provider provenance claim.


## Review pass additions

All refresh read/validate/write operations and revoke binding creation now run under BEGIN IMMEDIATE, including across SQLite connections. Independent worker connections race for one lease, exactly one succeeds; stale completion after revoke is rejected. Scope rejection clears locks and bumps generation; transient error never revives revoked state. Revoked installations cannot begin a new authorization implicitly. Fixture-only acceptSynthetic deliberately remains a fixture injection method, not an OAuth callback or evidence of consumed state. No external callback is mounted.

Source recheck: https://docs.zid.sa/oauth-troubleshooting establishes uninstall semantics, but https://docs.zid.sa/create-a-webhook only establishes optional Basic credentials for created webhook subscriptions. They do not establish app-uninstall ingress authentication. Salla event envelope: https://docs.salla.dev/partner-apis/app-events . Shopify raw HMAC verification: https://shopify.dev/docs/apps/build/webhooks/verify-deliveries .
