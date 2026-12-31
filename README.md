# ReviewAI

Customer feedback and AI-assisted review drafts for businesses. Customers must approve accurate drafts before posting; posting to Google is manual.

## Local development

Node.js 22 LTS and MongoDB Atlas are required.

```bash
npm ci
npm run dev
```

Create `.env.local` (never commit it):

```dotenv
MONGODB_URI=
AUTH_SECRET=
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-20b
# Optional expense estimates, INR per million tokens for one model:
GROQ_PRICED_MODEL=openai/gpt-oss-20b
GROQ_INPUT_INR_PER_MILLION=
GROQ_OUTPUT_INR_PER_MILLION=
```

Use a randomly generated AUTH_SECRET (at least 32 bytes of entropy). Use actual provider rates converted to INR, not estimated credit prices. Estimates exclude unpriced usage, failed calls and tax; verify against the provider invoice.

Register a separate private admin account in local development, then set its existing user document's role to admin in Atlas. Keep shop owners as business users. Admin: /admin. Business: /dashboard/business. New business requests are inactive and pending until an admin verifies payment and approves them. Each owner may have one pending request at a time; further shops require separate approval. Approve first, then allocate credits before testing the shop-specific review URL. Existing active shops retain their status. An admin can reject a pending request without deleting its record; the owner can submit another request. Enter an optional amount actually received (INR) during a credit top-up to record cumulative payments. This records manual credit-sale amounts only, not verified bank transactions, invoices or a payment history. One attempted AI call spends one credit; requests rejected before reservation do not spend credits.

## Controlled production pilot

Run `npm ci`, `npm run build`, and smoke-test the built app using `npm start`. On the hosting platform configure the same server-only environment variables and a reachable MongoDB deployment. Set the public HTTPS app URL in Auth.js as AUTH_URL where necessary. Production sign-in and business writes are opt-in: REVIEWAI_ENABLE_PRODUCTION_ACCESS=true. Public registration stays closed unless REVIEWAI_OPEN_REGISTRATION=true. Leave it closed for the initial pilot. Provision pilot accounts locally using the intended database or an authorized administrative process. Never change NODE_ENV to development to bypass guards.

Production login is capped per account and globally, registration globally, and business creation per owner. Shop AI requests have a five-second cooldown plus a prepaid credit limit. These are basic limits, not comprehensive bot protection or a security audit. Use platform abuse protection and monitor provider spend before opening public access. Verify HTTPS, sessions, owner isolation, admin-only controls, zero-credit handling, QR scans from a separate device, and direct Google review links. QR codes printed from localhost will not work on customers' phones.

Public launch still needs a security review, password recovery, email verification, privacy/terms, and billing integration if subscriptions are offered.
