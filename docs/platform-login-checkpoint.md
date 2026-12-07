# Multinent platform login checkpoint

Resume at the Step 1 approval gate. Step 0 was read-only. The user approved presenting the Step 1 proposal. Implementation and test execution are awaiting approval. No implementation files were changed and no tests were run.

## Scope and workflow

- Implement only `POST /api/platform/auth/login`, one approved step at a time.
- Before each implementation step, check `git branch --show-current` and `git status --short`. Stop if the branch differs from `superadmin_auth_feture`. At inspection, HEAD was `4ac509a`, the tree was clean, and GitHub matched HEAD.
- Preserve local changes. No commits, pushes, deployment, migrations, seeds, dependency installs, real email delivery or database integration tests without the applicable authorization in the brief.
- The original request is in `C:/Users/User/.codex/attachments/35279be3-e9b2-49a6-b565-ee754e5925c7/Pasted text.txt`. The OpenAPI YAML, sequence diagrams, SRS v2.3, HLD v1.7 and Database LLD v1.4 are in `D:/saas project/super admin`. The standalone API Catalogue v1.2 remains unverified. The Step 1 proposal used the supplied OpenAPI YAML as the HTTP contract.

## Step 0 findings

- The platform login POST already bypasses restaurant authentication in `src/proxy.ts`, after restaurant identity headers are stripped.
- The Prisma schema has the required `PlatformUser` fields. No database connection was made.
- Reuse the shared Prisma client, Zod and `parseBody`, DTO mapping, repository exception conventions, the dummy bcrypt comparison technique, Winston and Vitest mocks. Use dedicated platform token configuration, cookies and response mapping. Keep restaurant auth code out of the implementation.
- Verified login prepares tokens, persists the refresh hash and fixed deadline, then issues cookies. Unverified login issues only the encrypted verification cookie after email provider acceptance. The controlling SRS amendment permits a copied earlier challenge to remain valid through its original expiry, subject to account state and rate limits.
- Login requires trusted origin validation. Its YAML leaves the origin rejection status and code unresolved. Logout documents `403 INVALID_ORIGIN`.

## Step 1 proposal awaiting approval

Create `src/validation/PlatformAuth.ts`, `src/types/PlatformUser.ts`, `src/types/PlatformAuth.ts` and `src/types/PlatformTokenPayload.ts`. The preceding chat reply contains the complete proposed source. Existing implementation files require no edits.

- **D1a** Strict Zod object containing only email and password. Normalize email before validation with a 254-character maximum. Preserve password input and count 1–128 Unicode code points. Infer the request type.
- **D1b** Proposed later credential policy for direct bcrypt hashes. Inputs over 72 UTF-8 bytes pass through the schema, trigger a dummy comparison and receive generic `401 INVALID_CREDENTIALS`. Confirm provisioning compatibility before implementing the policy. This can be deferred independently.
- **D2a** Minimal internal credential record, explicit verified-user mapper, separate public and internal discriminated unions and the five documented login error codes.
- **D2b** Numeric Unix epoch seconds for internal expiration and OTP challenge timestamps.
- **D2c** Defer the trusted-origin error mapping pending approval and a contract amendment.
- **D3a** Dedicated access and refresh claim types with `sub`, `jti`, `iss: multinent`, `iat`, `exp` and their respective purpose and audience. Access includes the session fingerprint.
- **D3b** Proposed omission of the optional fixed `SUPER_ADMIN` access claim. This is a separate choice.

Approval can be given as `D1a YES, D1b DEFER, D2a YES, D2b YES, D2c YES, D3a YES, D3b omit`. Approved verification would use `npm exec --offline -- tsc --noEmit --incremental false` and focused in-memory schema checks. Report the results and stop for approval before Step 2.

Later approval gates cover the conditional session update, platform configuration, password verification, JWT signing and session binding, OTP encryption, email provider, rate limiting and trusted origin, cookies, service orchestration, the route, automated tests and final review.
