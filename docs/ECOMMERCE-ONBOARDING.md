# Three-provider ecommerce onboarding and acceptance status

Local preparation state as of 2026-11-22. Nothing here is deployed, no merchant app was
installed, no webhook subscription was created with a provider, and no message was sent.

## Zid

Event names and overview grounded in official docs (fetched 2026-11-22). Detailed field mappings below are provisional; see provenance correction:
- Webhook overview and event list: https://docs.zid.sa/webhooks
- Order events and payload notes: https://docs.zid.sa/webhook-events-order
- Abandoned cart events: https://docs.zid.sa/webhook-events-abandoned-cart
- Subscription is via the Merchant API "Create a Webhook" endpoint
  (https://docs.zid.sa/create-a-webhook). `conditions` are supported only for
  `order.create` and `order.status.update` (status values: new, preparing, ready,
  inDelivery, delivered, cancelled).
- `order.payment_status.update` fires on change to `paid` or `unpaid`; `unpaid`
  covers `pending`, `refunded`, `voided` (payment_status field + payment_status_change).
- Currency: order payload carries `order_total`/`currency_code` and
  `transaction_amount`/`transaction_amount_string`; the docs require partners to
  convert when store/order/COD currencies differ. We record order_total + currency_code.
- Some webhook payloads include non-deliverable placeholder emails; we never use email.

Implemented normalization (src/ecommerce.js, tests/ecommerce-zid.mjs, 39 assertions):
- abandoned_cart.created/completed share the AbandonedCartDetailed envelope
  {status, abandoned_cart, message}. Cart id is the source ref; `url` is the recovery
  link; `customer_name`/`customer_mobile`; amount from `cart_total`, currency parsed
  from `cart_total_string` (no standalone currency field in the schema).
  completed marks the cart converted (terminal).
- Order events share the Order payload. `id` (fallback `code`) is the source ref;
  payment_status paid maps to paid; order_status.code delivered → fulfilled,
  cancelled → cancelled (not erased by later sparse creates). Sparse updates never
  downgrade terminal statuses.
- Dedup fallback event key now includes the topic; identical bodies across different
  Zid topics no longer collapse (bug found by the new tests).

Deliberate limits (not invented semantics):
- the independent reference shows integer order store_id and UUID cart store_id; the official evidence here does
  not confirm the two are linked, so store matching is NOT enforced for Zid.
  Authentication remains the per-connection HTTP Basic credentials.
- No documented link between an abandoned cart and a later order, so conversion is
  tracked via abandoned_cart.completed only.

Synthetic replay tooling only: scripts/acceptance-replay.mjs accepts explicitly
marked synthetic fixtures and creates local test authentication against a throwaway
loopback service. It has no capture/listen mode and accepts no credentials or saved
auth headers. Its SYNTHETIC_CHECKS_PASS verdict is limited to HTTP status and record
count expectations, not provider authenticity or semantic/schema acceptance. No
real merchant data has been collected. tests/acceptance-replay.mjs: 10 assertions.

Field-provenance correction: the official schema pages fetched here exposed only
page titles/notes, not their detailed field tables. The detailed shapes used in the
candidate are from the independent Grovlix reference, which claims derivation from
Zid schemas. They have NOT been independently verified against official schemas.
Sources:
https://grovlix.github.io/salla-webhook-reference/zid/orders/order.create.html
https://grovlix.github.io/salla-webhook-reference/zid/abandoned-carts/abandoned_cart.created.html
https://grovlix.github.io/salla-webhook-reference/zid/orders/order.payment_status.update.html
Therefore the implementation is provisional, not complete merchant acceptance.

Remaining blockers before Zid is real:
1. Acceptance against a real merchant store: capture a live delivery per event (with
   merchant consent) to verify field-level assumptions (customer_mobile format,
   cart_total_string currency, envelope stability). The synthetic tool above does not collect or authenticate such captures.
2. Merchant app + webhook subscription creation (a merchant install action, not done).
3. WhatsApp opt-in evidence, approved template or open conversation window, and send
   transport (separate approval) before any recovery or order message.

## Salla

Existing mapping unchanged: signed webhooks (x-salla-signature), merchant id match,
abandoned.cart lifecycle (abandoned → converted on status purchased), order.created,
order/payment status events ledger. Blockers: real store onboarding and acceptance,
template/send approval. Store ref is the numeric merchant id.

## Shopify

Existing mapping unchanged: HMAC + shop domain verified. orders/create, orders/paid,
orders/fulfilled mapped; order → cart conversion via cart/checkout token linkage.
carts/create, carts/update, checkouts/create, checkouts/update are recorded as
observations only: Shopify has no "abandoned" webhook event, so cart observation is
NOT abandonment and triggers no recovery workflow. A real abandonment signal needs a
deliberate policy (e.g., checkout timeout) or the merchant's own abandoned-checkout
data, both unverified. Blockers: app distribution choice + read scopes, real store
acceptance, abandonment policy decision, template/send approval.

Unpaid payment updates now set payment-review and suppress older paid/fulfilled previews. Separate payment/fulfillment state axes and event ordering remain production review, not resolved by the single status field.
