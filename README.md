# ReviewAI

Customer-owned review drafts, business review pages, downloadable QR codes and NFC links. No automatic review posting.

## Local
Node 24, `npm ci`, copy `.env.example` to `.env.local`, configure MongoDB and AUTH_SECRET, then `npm run dev`. The public demo never calls an AI provider. Use a separate staging database.

## Pilot setup
Configure HTTPS APP_URL, random AUTH_SECRET (32+ chars), MONGODB_URI, RESEND_API_KEY, verified MAIL_FROM, GEMINI_API_KEY, optional GROQ_API_KEY and SUPPORT_WHATSAPP (international digits only) in the deployment environment. Do not commit actual secrets. For non-Vercel hosting set TRUSTED_CLIENT_IP_HEADER only if the trusted proxy overwrites incoming values. Enable ENABLE_PRODUCTION_AUTH=true after verification tests. Email verification and password recovery are separate from support; use the free email tier if eligible.

## Manual UPI onboarding
1. Owner registers and verifies email, then creates a business.
2. Verify the actual UPI receipt independently; keep a private payment record. Pilot annual price: INR 4,999 per business (operator may agree a different price).
3. Copy the business document _id from MongoDB Atlas and, with the intended database configured, run:
   `node --env-file-if-exists=.env.local scripts/activate-business.mjs BUSINESS_ID --confirm-paid`
4. The business gains one calendar year of AI access. This command refuses to reset an active plan. Renew after expiry. To revoke, set the BUSINESS's paidUntil to null in Atlas. The legacy user paidUntil field is no longer used for AI access. No gateway or public admin endpoint is required.
5. Owner downloads QR and copies the NFC link. Verify Google review destination and scan on a real phone.

## Credits and API budget
50 credits unlock on the activation date and each following Indian calendar day, up to 1,500 per 30-day cycle. Unused credits roll only within that cycle; 12 cycles provide 18,000 total. The last few days of a calendar year retain any final-cycle balance without unlocking more. One successful draft costs one credit. Failed requests restore the reserved credit; if a process crashes or a database write fails, an operator may need to reconcile a stuck reservation. Provider attempts may still incur charges. All manual Google reviews remain available without AI.

Gemini is primary; Groq is used only after a transient Gemini failure (or when Gemini is not configured). No provider retries, no parallel calls, and no fallback for safety blocks or invalid configuration. AI_GLOBAL_DAILY_LIMIT defaults to 500 combined provider attempts/day UTC; GROQ_DAILY_LIMIT defaults to 10 backup attempts/day. These are platform cost guards, not promised customer credits. Set them according to actual provider quotas before selling. High demand can temporarily exhaust them.

Monitor Atlas reviewai.credit_usage: each business/cycle has used (including in-flight reservations), geminiAttempts, groqAttempts, geminiInput, geminiOutput, groqInput, groqOutput. Token counts reflect reported usage, not unreported errors; compare provider billing dashboards. No review text is stored in usage records.

Before accepting payments: run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`; test verification/reset, owner isolation, rollover, simultaneous requests/refunds, QR downloads and Google links on staging. Configure privacy, terms, pricing/refund policy and support contact. Do not promise posted Google reviews or positive ratings. Test provider models using controlled requests and verify the commercial privacy terms.
