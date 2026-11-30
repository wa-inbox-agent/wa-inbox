# Durable operation uncertainty and provider ingress validators, v6

23 November 2026. Local only. No external transport, real tokens, custody, installation, messages or deployment. V4 is the preserved review baseline; v5 remains evidence/design. V6 is a complete replacement code delta from the original reviewed baselines, including unchanged owner v4 work. Do not stack older archives after v6.

## Implemented

### One durable operation lane

ProviderOperations uses an additive metadata-only SQLite table and partial unique index for one unresolved authorization/refresh operation per tenant+connection. BEGIN IMMEDIATE makes acquisition, state transitions and commit validation transactional. Independent workers now race authorization against refresh, not only refresh against refresh. Exactly one wins.

prepared → sent is an explicit durable boundary. Only never-sent prepared work can be cancelled. A sent operation whose lease elapsed becomes uncertain on inspection, never a fresh lease. It stays blocking across restart. A transient failure after send marks it uncertain and never returns retryAllowed=true. Authorization initiation, synthetic fixture replacement and a new refresh cannot bypass an unresolved operation. Scope failures cannot erase the uncertain lane. Revocation closes it and invalidates generation; late completion cannot commit.

Synthetic metadata completion requires the original operation proof, live generation and unexpired sent state. Once uncertain, this slice deliberately exposes NO recovery/retry API, including for Shopify. Implementing documented Shopify recovery safely is a later reviewed slice. Salla/Zid refresh must never gain generic replay by a timeout. Old v4 refresh lock rows fail closed even when their lease expired, because absence of an outcome is not proof of no external effect. No auto-migration erases them.

There is no network adapter, scheduler, actual credential persistence, custody decision or production OAuth callback. Existing synthetic fixture injection remains explicit and cannot replace an unresolved current operation. All accepted credential references still have the synthetic: prefix.

### Pure provider-specific ingress validators

No HTTP routes were added, no real secret was requested and no credential-bearing body is stored or returned.

- Zid app lifecycle: explicit app-scoped custom-header binding, constant-time equality, exact app_id, numeric store_id, store_uuid and app.market.application.uninstall. A successful result is disable-only metadata. It does not attach a tenant or create/revive an installation. Generic commerce Basic remains unsupported for app uninstall.
- Zid Store identity: match the expected numeric/UUID pair from a supplied token-bound response and validate the store IANA timezone. The result explicitly says webhookTimezoneEstablished=false. No API request or identity alias persistence occurs here.
- Salla Easy Mode authorization: raw-body HMAC before parsing; exact expected merchant and app.store.authorize; bounded bearer-token field validation, Unix-seconds expiry, explicit offline_access and required scope set. Result omits token fields, never returns readiness and requires independent merchant identity confirmation. The validator does not assert that a signed event proves fresh install or tenant authority.
- Shopify uninstall: raw HMAC plus exact canonical shop and topic headers. Body domain cannot select the tenant/store. Result is disable-only metadata.

Validators consume supplied bytes in memory solely for validation. They must never be wrapped in request-body logging/replay capture if later mounted. Routing, credential handling, provider transport and adoption remain disabled. No real install has been accepted.

## Evidence

- 31 durable operation checks: restart, explicit send boundary, uncertainty, scope/transient behavior, authorization/refresh exclusion, cancellation before send, old-lock refusal, synthetic override refusal and stale completion.
- 33 pure ingress checks: authentic synthetic shapes, wrong app/store/header/topic/signature, Unix expiry, exact scopes, field minimization, merchant binding and timezone boundary.
- 54 updated lifecycle checks and independent SQLite worker contention.
- Existing30 Salla,43 Zid,39 ecommerce HTTP,19 state,366 privacy/286 HTTP,21 signature,10 replay,7 configuration and5 offline drill checks pass, plus core/provider checks.
- Owner files remain identical to v4; no owner tests/code were changed in this slice. All visual/UI source files remain byte-identical to reviewed baselines. No visual change or new rendered UI is claimed.

## Unsupported and intentionally absent

No uncertain-operation recovery, verified reinstall generation ceremony, delayed lifecycle event reconciliation, mounted credential ingress, secure token storage, actual scopes/app acceptance, real provider exchange or refresh transport. Zid naive commerce chronology and Salla full-order settlement remain unresolved. One paid transaction is not a paid-order algorithm. Store timezone is not webhook timezone. Retention/deletion and key custody remain unchosen.

## Sources used

- https://docs.zid.sa/subscription-and-app-events-2490915m0
- https://docs.zid.sa/store-33664558e0
- https://docs.zid.sa/authorization
- https://docs.salla.dev/authorization
- https://docs.salla.dev/partner-apis/app-events
- https://docs.salla.dev/webhooks
- https://shopify.dev/docs/apps/build/webhooks/verify-deliveries
- https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens
- https://shopify.dev/changelog/posts/more-resilient-refreshes-for-expiring-offline-access-tokens

V5 contains the full evidence ledger and provider-specific OAuth design. This patch changes no payment, annual licence or customer-service billing policy.
