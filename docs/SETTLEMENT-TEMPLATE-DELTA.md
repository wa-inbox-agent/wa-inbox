# Settlement advisory and template variables delta, 27 November 2026

Local engineering only. No install, OAuth exchange, real token, message, deployment or spend. Stub transport and synthetic data.

## Template body variables on POST /api/outbound/send
- Optional `body_params`: ordered array of up to 10 strings or numbers, each 1 to 1024 characters, no newline, tab or run of 5 spaces (WhatsApp Cloud API rejects these in template parameters). Only valid together with `template_name`. Anything else returns 400 before any transport call.
- Values are forwarded as body text parameters through the existing `sendTemplateEx` (the same path quick-send and campaigns already use), pinned to the key's department number as before. Without `body_params` behaviour is unchanged (empty variables).
- Which Academy templates are approved, and how many variables each expects, is still unknown. A template that needs a different count than supplied will be refused by Meta, not by this code. Header variables and named parameters are not added.

## Salla whole-order settlement, advisory only
- `reconcileSalla` now adds `assessment` next to the unchanged `orderSettlement: 'review'`. It is derived from the complete verified transaction snapshot and the order total from the order details (`amounts.total`).
- States: `unpaid`, `pending` (initiated or pending transaction), `partially-paid`, `fully-paid-candidate` (advisory only), `refund-review` (any refunded or partial_refunded transaction, because refund amount semantics are not verified), `review` (missing or invalid total, currency mismatch, paid above total).
- Nothing reads `assessment` to change a cart or order record. It never marks an order paid, revives a purchase or enables a follow-up. Pure function `assessSallaSettlement`, 18 assertions.
- Order total field path comes from the official Orders schema already cited in SALLA-LIFECYCLE-DELTA.md. A real merchant fixture has not confirmed it.

## Salla fresh reinstall, still unresolved
The `salla_reinstall_freshness_unresolved` guard is unchanged. Nothing in the cited Salla documentation was found that proves a later authorize event is a fresh install rather than a replay, so no reinstall path was invented. Needs a real development-store observation.

## Evidence
Full sale suite: all 19 test files pass offline (department-privacy now includes 12 assertions for template variables; salla-settlement 18). UI files unchanged.
