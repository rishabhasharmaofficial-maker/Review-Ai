# ReviewAI

Customer-owned review drafts, business review pages, downloadable QR codes and NFC links. No automatic review posting.

## Local
Node 24, `npm ci`, copy `.env.example` to `.env.local`, configure MongoDB and AUTH_SECRET, then `npm run dev`. The public demo never calls an AI provider.

## Production pilot
Configure an HTTPS APP_URL, AUTH_SECRET (random, >=32 characters), MONGODB_URI, RESEND_API_KEY, verified MAIL_FROM, GEMINI_API_KEY, optional GROQ_API_KEY and SUPPORT_EMAIL in the deployment environment, not Git. For non-Vercel deployments, set TRUSTED_CLIENT_IP_HEADER only when the trusted proxy overwrites incoming values. Enable ENABLE_PRODUCTION_AUTH=true after verification tests. Set AI limits to fit the provider quota (defaults: 10 attempts/business/day, 50 total/day UTC). Gemini Flash-Lite is primary; Groq is used once only for a transient Gemini failure (network, timeout, 429 or 5xx), or when Gemini is not configured. Authentication/configuration errors and safety blocks never trigger fallback. GROQ_DAILY_LIMIT defaults to 10 backup attempts/day. Failed AI calls currently consume allowance; no automatic provider retries.

Paid access is manual for the initial pilot: after verifying payment and the customer's verified email, an authorized operator sets the user's paidUntil date in MongoDB Atlas (reviewai.users). Never expose database credentials to customers. Set paidUntil to null to revoke AI access. This is not automated billing. QR links continue working even after AI access expires.

Before launch: run lint, typecheck, build, test account verification/reset, cross-account isolation, quota limits, QR downloads and Google links on a staging deployment. Configure privacy notice, support, pricing, refund and cancellation terms before charging. Verify provider models and budget with controlled live requests only after staging tests. Keep both API keys in server environment variables; never commit .env.local. Do not claim that AI drafts or Google clicks equal posted reviews.
