# ReviewAI

Customer-owned review drafts, business review pages, downloadable QR codes and NFC links. No automatic review posting.

## Local
Node 24, `npm ci`, copy `.env.example` to `.env.local`, configure MongoDB and AUTH_SECRET, then `npm run dev`. The public demo never calls Groq.

## Production pilot
Configure an HTTPS APP_URL, AUTH_SECRET (random, >=32 characters), MONGODB_URI, RESEND_API_KEY, verified MAIL_FROM, GROQ_API_KEY and SUPPORT_EMAIL in the deployment environment, not Git. For non-Vercel deployments, set TRUSTED_CLIENT_IP_HEADER only when the trusted proxy overwrites incoming values. Enable ENABLE_PRODUCTION_AUTH=true after verification tests. Set AI limits to fit the provider quota (defaults: 10 attempts/business/day, 50 total/day UTC). Failed AI calls consume allowance; no automatic retries.

Paid access is manual for the initial pilot: after verifying payment and the customer's verified email, an authorized operator sets the user's paidUntil date in MongoDB Atlas (reviewai.users). Never expose database credentials to customers. Set paidUntil to null to revoke AI access. This is not automated billing. QR links continue working even after AI access expires.

Before launch: run lint, typecheck, build, test account verification/reset, cross-account isolation, quota limits, QR downloads and Google links on a staging deployment. Configure privacy notice, support, pricing, refund and cancellation terms before charging. Verify the chosen Groq model and budget with one controlled live request only after staging tests. Do not claim that AI drafts or Google clicks equal posted reviews.
