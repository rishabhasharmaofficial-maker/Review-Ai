import Link from "next/link";

export const metadata = {
  title: "Privacy, Terms & Support | ReviewAI",
  description: "ReviewAI privacy policy, terms of use, support and account deletion requests.",
};

export default function LegalPage() {
  const configured = process.env.REVIEWAI_SUPPORT_EMAIL?.trim();
  const email = configured && /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(configured) ? configured : undefined;

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-700">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3">
          <Link href="/" className="text-sm text-teal-700">← ReviewAI Home</Link>
          <h1 className="text-3xl font-bold text-slate-900">Privacy, Terms &amp; Support</h1>
          <p className="text-sm text-slate-600">Last updated: 1 January 2027</p>
          <nav aria-label="Legal information" className="flex flex-wrap gap-4 text-sm text-teal-700">
            <a href="#privacy">Privacy Policy</a>
            <a href="#terms">Terms &amp; Conditions</a>
            <a href="#support">Contact &amp; Support</a>
            <a href="#deletion">Account &amp; Data Deletion</a>
          </nav>
        </header>

        <section id="privacy" className="scroll-mt-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 leading-relaxed">
          <h2 className="text-2xl font-semibold text-slate-900">Privacy Policy</h2>
          <p>ReviewAI provides business profile management, QR review pages and optional AI-assisted writing. This notice explains how information is handled when you use the service.</p>
          <h3 className="font-semibold text-slate-900">Information we process</h3>
          <p>Business owners provide their name, email, password, business details and optional website, Google review and social links. Passwords are stored as hashes, not plaintext. We keep account status, usage records, credit balances, manually recorded payment amounts and necessary security and session information. Business names, general locations and configured review and social links may be visible on public QR pages.</p>
          <p>Customers can use public review pages without creating a ReviewAI account. If they use the optional AI writer, we process their chosen rating, experience options, language, tone and any feedback submitted through the service to generate a draft. The current app records AI usage metadata and Google-link clicks, not newly submitted review text. Older private feedback records, if any, may remain in business analytics. Hosting and security logs may contain technical information such as IP addresses.</p>
          <h3 className="font-semibold text-slate-900">Why and with whom information is processed</h3>
          <p>We use information to operate accounts, manage shops and credits, deliver account emails, generate optional drafts, measure usage, prevent abuse, resolve requests and meet legal obligations. Service providers include MongoDB Atlas for database storage, Groq for AI generation, Resend for email and the hosting provider for website infrastructure. Providers may process information outside India under their own applicable terms and privacy practices. Do not submit unnecessary sensitive or personal details in review inputs.</p>
          <p>Google reviews are submitted independently on Google. Instagram and WhatsApp links open external services. Their privacy practices and the information you choose to share there are governed by those services. ReviewAI does not require social follows or Google posting to use the optional draft writer.</p>
          <h3 className="font-semibold text-slate-900">Sessions, retention and security</h3>
          <p>We use necessary authentication and security cookies for signed-in sessions. ReviewAI does not currently include advertising trackers in its application code. We retain account and business information while needed to provide the service, resolve disputes and comply with legal obligations. Security records and backups may have separate retention periods. We use access controls and password hashing, but no online service can guarantee complete security.</p>
          <p>You may request access to, correction of or deletion of your personal information, or raise a privacy concern through <a href="#support" className="text-teal-700 underline">Contact &amp; Support</a>. We will verify the request and explain any applicable retention requirements. See <a href="#deletion" className="text-teal-700 underline">Account &amp; Data Deletion</a>.</p>
        </section>

        <section id="terms" className="scroll-mt-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 leading-relaxed">
          <h2 className="text-2xl font-semibold text-slate-900">Terms &amp; Conditions</h2>
          <p>By using ReviewAI, you agree to use the service lawfully and responsibly. Business account holders must be authorized to act for the business they register, provide accurate information and protect their login credentials. New shops may require manual approval.</p>
          <h3 className="font-semibold text-slate-900">Genuine reviews and third-party services</h3>
          <p>Use ReviewAI only to help real customers express their actual experiences. Do not create fake reviews, pressure customers, solicit only positive reviews, offer rewards in exchange for reviews, or require social follows. Customers choose whether to review and must check and edit AI drafts for accuracy. ReviewAI does not automatically publish Google reviews or guarantee ratings, rankings, review acceptance, sales or followers. ReviewAI is independent of Google, Instagram and WhatsApp; their applicable rules also apply.</p>
          <h3 className="font-semibold text-slate-900">Credits and manually arranged payments</h3>
          <p>ReviewAI currently has no integrated payment gateway or automatic recurring billing. Any paid service or credit purchase must be agreed separately with ReviewAI before payment. An admitted AI generation attempt uses one credit; requests rejected before the provider call are handled under the service's credit rules. If an attempt fails after reaching the provider, a credit is not automatically restored. Contact support for suspected duplicate charges, unused-credit questions or service failures. Any cancellation or refund request will be reviewed according to the agreed purchase terms and applicable law; nothing in these terms removes mandatory legal rights.</p>
          <h3 className="font-semibold text-slate-900">Availability and responsible use</h3>
          <p>Do not abuse request limits, access another person's account or data, submit unlawful content, or interfere with the service. Access may be restricted for security, abuse or violation of these terms. The service may be interrupted by maintenance or third-party failures. AI output may be inaccurate, and users are responsible for checking it. Nothing here excludes liability or rights that cannot lawfully be excluded.</p>
          <p>For service complaints, account questions or changes to these terms, contact <a href="#support" className="text-teal-700 underline">ReviewAI support</a>. Material changes should be communicated before they apply where required.</p>
        </section>

        <section id="support" className="scroll-mt-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 leading-relaxed">
          <h2 className="text-2xl font-semibold text-slate-900">Contact &amp; Support</h2>
          <p>For business approval, technical problems, payment questions, privacy concerns or account recovery, contact ReviewAI support. Include the business name and a short description of the issue. Never send passwords, authenticator codes, reset links, API keys or full payment credentials.</p>
          {email ? <a className="inline-block break-all font-semibold text-teal-700 underline" href={"mailto:" + email}>{email}</a>
            : <p className="text-amber-800">Public support email has not been configured yet. Contact the ReviewAI representative who onboarded your business.</p>}
          <p className="text-sm text-slate-600">Requests are handled manually. This page does not send a support ticket or verify your identity automatically.</p>
        </section>

        <section id="deletion" className="scroll-mt-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 leading-relaxed">
          <h2 className="text-2xl font-semibold text-slate-900">Account &amp; Data Deletion</h2>
          <p>Business owners can request account closure and deletion of personal data by contacting support from their registered email address. Customers who used a public review page can also contact support about information relating to them. We may request additional proportionate proof of account ownership; possession of an email address alone may not be sufficient.</p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Send a request with the subject “Account and data deletion request” and identify the account or shop. Do not send passwords or OTPs.</li>
            <li>Support verifies your identity, clarifies whether you want to close one shop or the entire account and explains the effect on access, QR codes, analytics and remaining credits.</li>
            <li>After confirmation, support disables the relevant access and handles deletion or anonymization of eligible data. Necessary legal, accounting, security or dispute records may be retained. Backup copies may remain until their applicable retention period ends.</li>
            <li>Support confirms the outcome and explains any information that must still be retained.</li>
          </ol>
          <p>Deleting a ReviewAI account does not delete Google reviews or change Instagram or WhatsApp accounts. Use those services' own controls for that purpose.</p>
          {email ? <a href={"mailto:" + email + "?subject=Account%20and%20data%20deletion%20request"} className="inline-block rounded-xl border border-teal-300 px-4 py-3 text-sm font-semibold text-teal-800">Request account deletion by email</a>
            : <a href="#support" className="text-teal-700 underline">See support contact options</a>}
          <p className="text-xs text-slate-600">This starts a manual request only. Nothing is automatically deleted when you open the email link.</p>
        </section>
      </div>
    </main>
  );
}
