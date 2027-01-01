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
# Maximum admitted AI attempts per UTC day, across shops and demo (0 pauses all AI):
REVIEWAI_AI_DAILY_LIMIT=1000
# Optional expense estimates, INR per million tokens for one model:
GROQ_PRICED_MODEL=openai/gpt-oss-20b
GROQ_INPUT_INR_PER_MILLION=
GROQ_OUTPUT_INR_PER_MILLION=
```

Use a randomly generated AUTH_SECRET (at least 32 bytes of entropy). Use actual provider rates converted to INR, not estimated credit prices. Estimates exclude unpriced usage, failed calls and tax; verify against the provider invoice.

Register a separate private admin account in local development, then set its existing user document's role to admin in Atlas. Keep shop owners as business users. Admin: /admin. Business: /dashboard/business. New business requests are inactive and pending until an admin verifies payment and approves them. Each owner may have one pending request at a time; further shops require separate approval. Approve first, then allocate credits before testing the shop-specific review URL. Existing active shops retain their status. An admin can reject a pending request without deleting its record; the owner can submit another request. Enter an optional amount actually received (INR) during a credit top-up to record cumulative payments. This records manual credit-sale amounts only, not verified bank transactions, invoices or a payment history. One attempted AI call spends one credit; requests rejected before reservation do not spend credits.

## Controlled production pilot

Run `npm ci`, `npm run build`, and smoke-test the built app using `npm start`. On the hosting platform configure the same server-only environment variables and a reachable MongoDB deployment. Set the public HTTPS app URL in Auth.js as AUTH_URL where necessary. Production sign-in and business writes are opt-in: REVIEWAI_ENABLE_PRODUCTION_ACCESS=true. Public registration stays closed unless REVIEWAI_OPEN_REGISTRATION=true. Leave it closed for the initial pilot. Provision pilot accounts locally using the intended database or an authorized administrative process. Never change NODE_ENV to development to bypass guards.

Production login is capped per account and globally, registration globally, and business creation per owner. Shop AI requests have a five-second cooldown plus a prepaid credit limit. The shared AI cap defaults to 1,000 admitted attempts per UTC day, including the admin demo (also limited to 20/hour). It is a request ceiling, not a currency budget. Requests refused before the provider call by the cap have their reserved shop credit restored. JSON APIs accept same-origin browser requests with application/json and at most 32 KiB of body data. Browser response headers restrict embedding, MIME sniffing and access to camera/microphone/location. These are basic limits, not comprehensive bot protection or a security audit. Use platform abuse protection and monitor provider spend before opening public access. Verify HTTPS, sessions, owner isolation, admin-only controls, zero-credit handling, QR scans from a separate device, and direct Google review links. QR codes printed from localhost will not work on customers' phones.

Public launch still needs a security review, configured and tested email recovery, email verification, privacy/terms, and billing integration if subscriptions are offered.

## Security launch checklist

- Rotate any previously shared Groq API key, MongoDB database password and AUTH_SECRET. Never paste secrets into chat or GitHub. Verify that old credentials are revoked and deployment values updated.
- Use an application-specific Atlas user scoped to read/write the reviewai database, not an Atlas admin; restrict database network access to the hosting environment as supported. Enable backups and MFA for hosting, GitHub and Atlas accounts.
- Use HTTPS on the public domain and set AUTH_URL to that origin. Keep public registration closed until ready to onboard customers. Use a separate strong admin password.
- Run npm audit --omit=dev and npm run build using the actual installed dependencies. Review advisories and upgrade affected packages deliberately; do not blindly force upgrades.
- Enable hosting firewall/rate limiting for authentication and AI endpoints. Monitor 429s, error logs and actual provider billing. The request cap is not proof of a spending cap in rupees; configure a provider-side budget or quota where available.
- Before public launch, configure and test application admin MFA (required for production) and add email verification; test password recovery and session revocation, privacy disclosures and stronger CSP with browser testing.

## Password recovery

Set AUTH_URL to the exact public HTTPS origin (http://localhost:3000 is supported for local tests), RESEND_API_KEY to a send-only API key, and REVIEWAI_EMAIL_FROM to a sender on your verified Resend domain. Keep these server-only and never commit them. Disable click tracking for recovery links. Recovery uses the Resend HTTPS API with no extra npm dependency. Test sending to a real registered business email before deployment; provider acceptance does not guarantee inbox delivery. Public recovery applies only to active business accounts. Recover the private admin account through a verified manual administrative process. No registration email verification is added. Forgotten email addresses require the owner to identify their address or contact you for manual ownership verification; do not disclose account identifiers to an unverified requester.

Reset links expire in 30 minutes, replace older links, and are consumed atomically. Only token hashes are stored; password reset increments a session version to invalidate earlier JWT sessions on subsequent authentication checks. Requests and reset attempts are rate limited; account-specific email work runs after the generic response. Test expired/reused links, old passwords, existing browser sessions, and email delivery. No TTL index is used on user records.

For local-only recovery troubleshooting, set REVIEWAI_RECOVERY_DEBUG=true with a localhost AUTH_URL, restart the server, and inspect the terminal. The logs distinguish no eligible business account, request limits, provider rejection and provider acceptance. They never print email addresses, API keys, reset tokens or raw provider responses. Disable this flag after testing. Resend's onboarding@resend.dev sender can only deliver real messages to the authorized account email; arbitrary recipients need a verified domain. A successful API response is not proof of inbox delivery. Check Resend Emails for delivery status.

## Shop review analytics

Approved shops have a Reviews & Analytics page under My Businesses. Customers may open the shop's configured Google review link directly without using AI or select genuine experience options to generate an optional draft. After generation, they may verify and copy the draft, then open Google using the direct review link. Customers paste or write their own review and submit it on Google; the device, browser and Google sign-in state determine whether Maps or a browser review interface opens. ReviewAI does not post reviews automatically. No separate private feedback submissions are accepted. Historical private feedback records, if any, remain available to the authenticated shop owner and are clearly distinguished from published Google reviews. Analytics tracks AI drafts and best-effort Google-link clicks over 7, 30 or 90 calendar days (UTC); clicks are not proof of a posted review. No Google Business Profile API integration is included. Review privacy, retention and hosting abuse protection before public launch.

## Admin approval notifications

The admin dashboard shows all pending requests at the top and refreshes every 30 seconds while visible (unless a form field is focused). The queue works independently of email delivery. To enable optional email alerts for newly created requests, set REVIEWAI_ADMIN_NOTIFICATION_EMAIL to an address you control, with valid RESEND_API_KEY and REVIEWAI_EMAIL_FROM. The testing sender can send only to the Resend account email. Alerts are best-effort, limited to 20 per UTC hour, and do not include customer details or reset links. Older pending requests appear in the dashboard, but do not trigger retroactive emails. No browser push or background notification subscription is included.

## Shop social links

Business owners can add their own Instagram profile and WhatsApp channel URLs in the new business request or Edit Business > Business Social Links. Existing shops can leave these fields empty. The My Businesses card links directly to these fields. Each approved active shop's public QR review page displays only its own configured follow buttons, which open in a new tab. The Google review link and AI writing remain independent; following is entirely optional. No global ReviewAI social links or pop-up are required. URLs are validated against HTTPS profile/channel paths and are not a verification of social account ownership. Previous global SiteSettings database records are left untouched and no longer read. No automatic following or follower tracking is included.

## Admin authenticator setup (required before npm start)

Production mode, including local npm start, now requires an authenticator code for the private admin account. Business users still sign in with their existing password. Only one admin email is supported by this environment-based configuration. Set these server-only values before restarting:

```dotenv
REVIEWAI_ADMIN_MFA_EMAIL=your_existing_private_admin_email
REVIEWAI_ADMIN_TOTP_SECRET=your_generated_32_character_base32_secret
REVIEWAI_ADMIN_MFA_REQUIRED=true
```

Generate a fresh 160-bit secret privately on your own computer with Node (do not send the output anywhere):

```sh
node -e "console.log(Array.from(require('node:crypto').randomBytes(32), b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[b & 31]).join(''))"
```

Use the same secret in .env.local and in a trusted authenticator app's manual account setup (time-based, SHA-1, 6 digits, 30 seconds). Use a unique account label ReviewAI Admin. Store an offline protected recovery copy; do not email or screenshot it. On the server use mode 0600 for .env.local. Keep the host clock synchronized. Existing admin sessions without MFA are rejected on subsequent authentication checks in production. One valid time step can be used only once; wait for a fresh code when testing. Secret/email changes invalidate old admin MFA sessions. If the phone is lost, verify ownership offline, replace the secret on the server, restart, and enroll a new authenticator. There is no public MFA reset or self-service admin password reset. Development mode may omit MFA only for local work; never expose a dev server. See DEPLOYMENT.md for VPS setup.

## Legal information and support

The /legal page includes Privacy Policy, Terms & Conditions, Contact & Support and Account & Data Deletion sections. Set REVIEWAI_SUPPORT_EMAIL in .env.local to a dedicated public mailbox that you monitor; do not publish the private admin login address by default. Rebuild the static page after changing the email. A Gmail address can be used initially; a branded support address is preferable. The email link is not an automated ticketing system. No automatic deletion or payment/refund system is added. Before public launch, review these draft policies with qualified counsel; confirm the actual legal operator, contact/grievance details, retention schedule, provider data handling, commercial terms and applicable law. Keep a copy of published policy revisions. A registration notice is not a stored consent/terms acceptance log.

Manual account/data deletion runbook: verify ownership via an existing authenticated account or a proportionate independent verification process (never request passwords or OTPs). Confirm scope (single shop vs entire account), pending payments/credits and consequences. For whole-account closure, an authorized operator disables the business user and increments sessionVersion, clears outstanding reset tokens, and disables affected businesses so QR and AI access stop. For a single shop, suspend only that shop. Take an appropriately protected backup if needed, identify relevant records in users, businesses, AI usage, feedback events and service-provider logs, and document applicable accounting, legal, security and dispute retention obligations. Delete or anonymize eligible records by verified user ID and exact business slugs only, never broad unscoped database commands. Arrange backup expiry and avoid resurrecting deleted records during restore. Record the outcome and respond to the requester. This manual workflow must be tested before accepting deletion requests; do not treat suspension alone as deletion. No database changes are performed by the /legal page.
