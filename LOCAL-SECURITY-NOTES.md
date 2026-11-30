# Sale security candidate, local only

Based on the released ecommerce source copy. Not committed, uploaded or deployed. No live account changes, real merchant install, messaging or payment tests. Chamber and Academy were untouched.

## Prepared
- Fail-closed employee API boundary, scoped contacts, internal notes, canned replies, reports, templates, API keys and per-number bot behavior. Ambiguous legacy private records stay owner-only.
- UI escaping and owner template grants, plus an explicit unassigned-employee denial.
- Strict Meta raw-byte signature validation. This candidate rejects ingress with HTTP 503 until the correct App Secret exists, and rejects invalid signatures with HTTP 403. Unlike the Chamber compatibility setting, an environment flag does not bypass this candidate. This is not live enforcement.
- WABA and known-number checks, duplicate suppression and number-scoped delivery statuses. Webhook payloads cannot enroll numbers.
- Write-only App Secret setting, redacted backup, owner-triggered read-only Meta number verification. No Meta registration/subscription change.
- Sale annual licensing, expiry send restrictions, setup, branding, seven help links, stored Meta fallback and ecommerce hooks retained. Fixed the existing literal credential-key typo in the sale transport helper, tested only with a stub.
- Removing a department with linked data now returns 409 pending an explicit retention/erasure decision. No new data-loss policy was chosen.

## Verification
- 366 assertions across 286 isolated HTTP calls in the employee/security/sale-license matrix.
- 21 raw-byte signature HTTP assertions.
- 32 ecommerce integration assertions plus provider-authentication/event-mapping suite.
- 7 stored Meta configuration/asset-verification/credential-key assertions.
- Desktop owner settings/template grants and mobile settings visually inspected. No horizontal overflow.
- All transport/provider calls in tests are stubs. No real sends, credentials or paid activity.

## Gates before any deployment
A fresh deployment/reset approval is required; the previous reset approval is consumed. Preserve a current backup and verify persistence. Configure the intended account App Secret and verify its number. Decide retention behavior if deletion is needed. The stricter ingress behavior needs explicit deployment review. Independent review and one separately approved real acceptance test remain necessary. Ecommerce remains preview-only, including Zid normalization and all real merchant/sending gates. OTP is prepared separately and is not activated by this candidate.

Run the portable tests with Node 22 and the existing project dependencies. No tests require a provider account.
