# Historical v10 scope, superseded by CORE-COMPLETION-V11.md

# Provider callback, authorization-event and exchange handlers v10
23 November 2026. Complete replacement delta against original reviewed baselines, supersedes v9 code. Owner remains identical to v9. V5 evidence and V7 design remain complementary. V9 baseline preserved in separate directories/archive.

## Actual implementation, not another status simulator

ProviderProtocol builds provider-specific authorization requests, consumes session-bound one-use callback state, verifies callback identity, constructs exact exchange request specifications and executes them through an explicitly injected synthetic-only request transport. It is not connected to global fetch. Real credentials/codes/tokens are rejected by synthetic: format guards. No custody implementation was selected, and no actual credentials are stored. Only nonsecret alias/scope metadata, callback generation, event digests and existing synthetic credential references persist.

Mounted conditional handlers when and only when protocolOptions plus a session resolver are explicitly injected:

- Admin POST /api/ecommerce/connections/:id/authorize creates state bound to tenant/connection/session and current credential generation. Authorization URL is returned marked openAllowed=false, never redirected/opened. Synthetic callback host required.
- Admin GET /api/ecommerce/connections/:id/callback accepts Zid/standalone Shopify callback. Scalar-only query parsing rejects repeated/array parameters. Shopify exact shop/timestamp/query-HMAC validation precedes state consumption. State from another session/tenant, expired/replayed or old generation fails before request transport. Denial consumes state without creating credentials.
- Raw POST /hooks/ecommerce-authorization/:connectionId handles Salla Easy Mode separately, signature before parsing, expected merchant/scopes/Unix expiry, synthetic token fields only. It never enters the commerce event ledger/capture. Token-bound supplied user-info response must match merchant.id, not the authorizing user id. Duplicate signed authorization payload is acknowledged via digest without redoing transport or changing generation.

Ordinary server startup does not inject these dependencies, so these routes remain absent there. This is effect-disabled protocol implementation and route wiring exercised by local HTTP, not merchant install acceptance.

## Provider specifics

Zid: POST https://oauth.zid.sa/oauth/token body contains grant_type=authorization_code, client_id, client_secret, exact redirect_uri and code. Response fields authorization/access_token/refresh_token are distinct. Token-bound GET https://api.zid.sa/v1/managers/account/store sends Authorization: Bearer authorization and X-Manager-Token: access_token. Known numeric/UUID pair must match expected binding and original store_ref. Exact aliases persist atomically with generation acceptance. Scope readiness is endpoint-capability-only, not proof every requested Zid scope was granted.

Shopify standalone: authorization URL scopes/state, canonical myshopify shop binding, callback query HMAC and five-minute synthetic freshness bound, exchange expiring=1. Granted response scopes verified with Shopify write/read implication only. Embedded token exchange remains unimplemented because app mode has not been selected/verified.

Salla: Easy Mode only, no browser callback fiction. Config must explicitly supply one of the two documented user-info URLs, no guessed default or fallback. Tests inject the accounts endpoint; real host/version acceptance remains unresolved. Identity may be authorized by a team user, but merchant.id must match. Return remains operationalReady=false.

## Durability and uncertainty

Every exchange/identity operation takes the existing per-installation authorization lane, marks sent before invoking transport, and commits credential reference+identity metadata atomically. A failed/ambiguous exchange or identity response leaves uncertain state, blocks another attempt and does not invoke generic retry. Revocation or credential-generation change invalidates stale callbacks and late results. Multiple issued states cannot roll back an already accepted generation. No automatic reinstall recovery is introduced. Known alias conflicts do not overwrite prior identity.

## Evidence

33 protocol assertions and15 actual local HTTP assertions: exact Zid request/header mapping, Shopify expiring exchange/HMAC/shop/state, Salla raw credential-event identity and duplicate acknowledgement, no credential ledger leak, cross-session/tenant/staff rejection, uncertain lost response and revocation/generation replay.

Affected inherited suites:31operation,54lifecycle,30Salla,43Zid,45onboarding+commerce HTTP pass. No UI files changed relative to v9, so its inspected visual evidence remains applicable. No need to rebuild unchanged owner UI/tests.

## Real remaining gates, not production completion

No real credential store, production session/callback-origin binding, actual app/client identity/scopes, merchant install, external request transport, refresh transport/scheduler, user-info host acceptance, embedded Shopify mode or genuine reinstall/uncertainty recovery. These are not claimed complete by a fake response. Real scopes/app mode and authorized development-store acceptance follow once the reviewed credential adapter/custody contract is selected. Do not open fixture authorization URLs or send synthetic callbacks to providers.

Source: https://docs.zid.sa/authorization and https://docs.zid.sa/oauth-troubleshooting (token endpoint and exact five body fields), https://docs.zid.sa/store-33664558e0 , https://docs.salla.dev/authorization , https://docs.salla.dev/partner-apis/app-events , https://docs.salla.dev/merchants/user-info , https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/authorization-code-grant .

No deployment/reset, real keys/credentials, valid licence issuance, merchant install, outbound messages or spend. Existing annual/manual billing and production/signing guards unchanged.
