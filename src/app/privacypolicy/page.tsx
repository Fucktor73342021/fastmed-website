import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy — FlashMed',
  description: 'FlashMed™ Privacy Policy v5.0 — CIN: U73100WB2026PTC276243. Covers use of DeepSeek AI in the Doczy health guide and AI-powered Search. Compliant with DPDP Act 2023, IT Act 2000, and Google Play Developer Policies.',
  alternates: { canonical: 'https://flashmed.in/privacy-policy' },
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div style={{ marginBottom: 20 }}>
    <h2 style={{ fontSize: 15, fontWeight: 800, color: '#1a1a2e', marginBottom: 10, marginTop: 4, background: 'linear-gradient(90deg,#1a6bcc11,transparent)', padding: '6px 10px', borderRadius: 6, borderLeft: '3px solid #1a6bcc' }}>{title}</h2>
    {children}
  </div>
);

const Bullet = ({ children }: { children: React.ReactNode }) => (
  <p style={{ fontSize: 13, lineHeight: '20px', color: '#333', marginBottom: 8, paddingLeft: 14 }}>• {children}</p>
);

const Bold = ({ children }: { children: React.ReactNode }) => (
  <strong style={{ fontWeight: 800, color: '#1a1a2e' }}>{children}</strong>
);

export default function PrivacyPolicy() {
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg,#0d1117 0%,#0f1b2d 100%)', color: '#D1D5DB', fontFamily: "'Inter',system-ui,sans-serif", padding: '0 0 48px' }}>
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '0 20px' }}>
        <div style={{ textAlign: 'center', padding: '48px 0 36px' }}>
          <a href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 28, textDecoration: 'none' }}>
            <div style={{ width: 36, height: 36, background: 'linear-gradient(135deg,#1a6bcc,#145bb3)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>💊</div>
            <span style={{ fontSize: 22, fontWeight: 900, background: 'linear-gradient(135deg,#1a6bcc,#00aaaa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>FlashMed</span>
          </a>
          <h1 style={{ fontSize: 20, fontWeight: 900, color: '#1a6bcc', marginBottom: 4, marginTop: 0 }}>FLASHMED™ PRIVACY POLICY</h1>
          <p style={{ fontSize: 12, color: '#9CA3AF', lineHeight: '18px', margin: 0 }}>
            CIN: U73100WB2026PTC276243 | UDYAM: WB-13-0148760 | Effective Date: 20 May 2026 | Version 5.0<br />
            Last Updated: 02 September 2026<br />
            FlashMed™ is a product of Flashverse Labs Private Limited<br />
            Compliant with: Information Technology Act, 2000 | Digital Personal Data Protection Act, 2023 | Google Play Developer Policies
          </p>
        </div>

        <div style={{ background: 'rgba(255,255,255,0.97)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, padding: '32px 28px' }}>

          <Section title="1. WHO WE ARE — TECHNOLOGY AGGREGATOR AND CONNECTOR">
            <Bullet>
              <Bold>FlashMed™</Bold> is a product and registered trademark of{' '}
              <Bold>Flashverse Labs Private Limited</Bold>, a company incorporated under the Companies Act, 2013,
              with CIN: U73100WB2026PTC276243 and UDYAM Registration No. WB-13-0148760. FlashMed™ operates
              exclusively as a <Bold>technology aggregator and connector platform</Bold> under Section 79 of the
              Information Technology Act, 2000, and the Information Technology (Intermediary Guidelines and
              Digital Media Ethics Code) Rules, 2021.
            </Bullet>
            <Bullet>
              <Bold>FLASHMED™ IS NOT AN E-PHARMACY.</Bold> FlashMed™ does not hold any drug licence. All
              medicines are sold, stocked, and dispensed exclusively by independent licensed Pharmacy Partners.
              FlashMed™ merely provides a technology platform for customers to discover and connect with such pharmacies.
            </Bullet>
            <Bullet><Bold>Registered Office:</Bold> 12 Md Asfaque Akhtar, New Dakbanglow Bus Stand, Dhuliyan, Murshidabad, West Bengal — 742202, India.</Bullet>
            <Bullet><Bold>Contact for Privacy Matters:</Bold> support@flashmed.in</Bullet>
          </Section>

          <Section title="2. WHAT DATA WE COLLECT">
            <Bullet><Bold>2.1 Identity Data:</Bold> Full name (collected at registration), date of birth, gender.</Bullet>
            <Bullet><Bold>2.2 Contact Data:</Bold> Mobile number (mandatory, used as your unique account identifier), email address (optional), delivery address, billing address.</Bullet>
            <Bullet>
              <Bold>2.3 Authentication Data:</Bold> We use <Bold>One-Time Password (OTP) verification via SMS</Bold> for all
              login and registration. No passwords are created or stored by users. OTPs are temporary (valid 10 minutes),
              stored as bcrypt hashes, and immediately invalidated after use.
            </Bullet>
            <Bullet><Bold>2.4 Health Data:</Bold> Prescription images (uploaded solely for the Pharmacy Partner&apos;s verification), product order history, blood type (voluntary, for Blood SOS), known allergies (voluntary).</Bullet>
            <Bullet><Bold>2.5 Location Data:</Bold> Real‑time GPS with explicit consent, used only for delivery coordination and proximity‑based Blood SOS alerts. Approximate location (city name only) may be sent as anonymous context to Doczy AI. <Bold>Precise GPS coordinates are never sent to any AI service.</Bold></Bullet>
            <Bullet>
              <Bold>2.6 Payment Data:</Bold> Transaction references, UPI IDs, payment tokens. <Bold>We NEVER store</Bold> full card numbers, CVV, expiry, or banking passwords. All payment processing is handled by Cashfree Payments, an RBI‑authorised PCI‑DSS compliant aggregator.
            </Bullet>
            <Bullet><Bold>2.7 Device Data:</Bold> Device ID, OS version, app version, push notification token, crash logs – for technical support and performance improvement only.</Bullet>
            <Bullet>
              <Bold>2.8 AI Feature Data — Search (DeepSeek via FlashMed Backend):</Bold> When you use the FlashMed
              Search feature, your typed or voice-converted search query text (maximum 200 characters) is sent to the
              FlashMed backend, which forwards it to the <Bold>DeepSeek AI API</Bold> to understand the intent of your
              query and expand search terms. <Bold>Only the query text itself is sent. Your name, mobile number, address,
              account details, prescription images, medical history, and payment information are never sent to DeepSeek.</Bold>{' '}
              The DeepSeek API key is held securely on the FlashMed backend server — it is never included in the app&apos;s
              code or binary.
            </Bullet>
            <Bullet>
              <Bold>2.9 AI Feature Data — Doczy (DeepSeek via FlashMed Backend):</Bold> Doczy is FlashMed&apos;s AI health
              guide that helps you describe symptoms and find the right medical specialist. When you use Doczy, your
              typed message (maximum 500 characters), the last 12 messages of your conversation session, and optionally
              your approximate city name and selected medical specialty category are sent to the FlashMed backend, which
              forwards them to the <Bold>DeepSeek AI API</Bold>. <Bold>Your name, mobile number, Aadhaar, date of birth,
              prescription images, order history, payment details, and any other personally identifiable information are
              never sent to DeepSeek.</Bold> Doczy conversation sessions are stored only on your device for 24 hours and
              then automatically deleted. They are not stored on FlashMed servers.
            </Bullet>
            <Bullet>
              <Bold>2.10 We explicitly DO NOT collect:</Bold> Aadhaar number, PAN, biometric data, user-chosen passwords,
              racial/ethnic origin, religious or political beliefs, sexual orientation, or any data unnecessary for the
              described services.
            </Bullet>
          </Section>

          <Section title="2A. DEEPSEEK AI — HOW IT IS USED, WHAT IT RECEIVES, AND YOUR PROTECTIONS">
            <Bullet>
              <Bold>What is DeepSeek?</Bold> DeepSeek is a third-party Artificial Intelligence (AI) / Large Language
              Model (LLM) service provided by DeepSeek AI (deepseek.com). FlashMed™ uses the DeepSeek API exclusively
              through a secure server-side proxy at <Bold>api.flashmed.in</Bold>. The DeepSeek API key is stored only
              in Railway environment variables on the FlashMed backend server — it is <Bold>never present in the app
              binary, source code, or client device</Bold>, and cannot be extracted by decompiling the APK.
            </Bullet>
            <Bullet>
              <Bold>Specific Use 1 — AI-Powered Search Intent (Search Feature):</Bold><br />
              • What DeepSeek receives: Only the raw text of your search query (max 200 characters). Nothing else.<br />
              • What DeepSeek does: Interprets natural language and multilingual queries (Hindi/Bengali/English),
              expands your query into related search terms, and identifies the most relevant medical service category.<br />
              • Example: A search for &quot;khansee ki dawa&quot; (cough medicine in Hindi) is understood and routed to pharmacy results.<br />
              • When it runs: Only for search queries of 4 or more characters. Results are cached on your device for 24 hours and on the FlashMed backend (Redis) for 24 hours — so the same query is never sent to DeepSeek twice within 24 hours.<br />
              • Fallback: If DeepSeek is unavailable or slow (over 5 seconds), search works normally without AI.
            </Bullet>
            <Bullet>
              <Bold>Specific Use 2 — Doczy AI Health Guide (Doctor Booking Feature):</Bold><br />
              • What DeepSeek receives: Your typed message (max 500 chars), up to 12 prior messages from the current session, and optionally your city name and medical specialty you are browsing.<br />
              • What Doczy does: Understands your described symptoms and responds with guidance on which type of medical specialist to consult. It then triggers an in-app search to show you available doctors.<br />
              • What Doczy does NOT do: Diagnose conditions, prescribe medicines, or provide treatment instructions. FlashMed&apos;s backend actively scans every Doczy response and removes any content containing diagnoses, prescriptions, or medicine names before showing it to you.<br />
              • Rate limits: Maximum 10 Doczy messages per hour and 30 per day per user account, enforced both on your device and on the FlashMed server (Redis-backed). This prevents abuse and controls AI costs.<br />
              • Session data: Doczy conversation history is stored only on your device for 24 hours, then auto-deleted. It is not saved on FlashMed servers or shared with anyone.
            </Bullet>
            <Bullet>
              <Bold>Security Architecture — DeepSeek Integration:</Bold><br />
              • The DeepSeek API key is NEVER in the app — zero risk from APK decompilation.<br />
              • All calls to DeepSeek pass through api.flashmed.in (FlashMed&apos;s backend), which authenticates each request with the user&apos;s JWT token.<br />
              • Each AI request carries a unique X-Request-ID for server-side tracing — supporting accountability even at millions of concurrent users.<br />
              • Your personal data (name, phone, address, prescriptions) is stripped before any data is forwarded to DeepSeek.<br />
              • Exponential backoff with jitter is used for retries — preventing thundering herd under load.
            </Bullet>
            <Bullet>
              <Bold>CRITICAL DISCLAIMER — DeepSeek / Doczy AI IS NOT A DOCTOR:</Bold>{' '}
              <Bold>All responses from Doczy are for general informational purposes only and help guide you to the
              right type of medical specialist. They do NOT constitute medical advice, diagnosis, treatment
              recommendations, or prescription guidance of any kind.</Bold> Always consult a qualified, licensed
              medical professional before making any healthcare or medication decision. FlashMed™ and DeepSeek AI
              expressly disclaim all liability for any harm arising from reliance on AI-generated content.
            </Bullet>
            <Bullet>
              <Bold>No Automated Medical Decisions:</Bold> Neither Doczy nor the AI-powered search make any automated
              final decisions about your healthcare, access to medicines, or your legal rights. All such decisions
              require a licensed human professional (doctor or pharmacist).
            </Bullet>
            <Bullet>
              <Bold>Your Control Over AI Features:</Bold><br />
              (a) You may choose not to use the Search AI or Doczy — all core Platform services function fully without AI.<br />
              (b) To request deletion of AI session data from your device, clear app data from your device settings.<br />
              (c) To report any harmful or incorrect Doczy response, email support@flashmed.in with subject &quot;Doczy Report — [Your Phone Number]&quot;.
            </Bullet>
            <Bullet>
              <Bold>Children and AI:</Bold> AI-powered features (Search AI and Doczy) are strictly not available to
              users under 18 years of age. We do not use AI to process data of minors.
            </Bullet>
            <Bullet>
              <Bold>DeepSeek&apos;s Own Privacy Policy:</Bold> Data forwarded to DeepSeek is subject to DeepSeek AI&apos;s
              privacy policy (available at deepseek.com). FlashMed™ does not share your personally identifiable
              information with DeepSeek. Only anonymised query text and conversation context, as described above,
              is forwarded.
            </Bullet>
          </Section>

          <Section title="3. HOW WE USE YOUR DATA">
            <Bullet><Bold>3.1 Order Fulfillment:</Bold> To transmit your order and prescription to licensed Pharmacy Partners, coordinate delivery, and process payments.</Bullet>
            <Bullet><Bold>3.2 Blood SOS Alerts:</Bold> To send time‑bound alerts to voluntary donors within a 5‑km radius. Location data is used <Bold>only during the SOS event</Bold> and not retained beyond its duration.</Bullet>
            <Bullet><Bold>3.3 Customer Support:</Bold> To resolve grievances, process refunds, and investigate disputes.</Bullet>
            <Bullet><Bold>3.4 Safety &amp; Compliance:</Bold> To prevent fraud, detect fake prescriptions, comply with legal obligations (including lawful government requests under the Code of Criminal Procedure, 1973), and enforce our Terms.</Bullet>
            <Bullet>
              <Bold>3.5 AI Feature Delivery — Search:</Bold> To forward your search query text to DeepSeek AI (via
              our secure backend proxy) to expand search results and improve search relevance. Your identity is never forwarded.
            </Bullet>
            <Bullet>
              <Bold>3.6 AI Feature Delivery — Doczy:</Bold> To forward your Doczy message and anonymous session
              context to DeepSeek AI (via our secure backend proxy) to generate a response guiding you to the right
              medical specialist. Your identity is never forwarded.
            </Bullet>
            <Bullet>
              <Bold>3.7 ABSOLUTE PROHIBITION ON SALE OF DATA:</Bold> We will <Bold>never</Bold> sell, rent, trade,
              or monetise your personal data or AI interaction data to any third party for any commercial purpose.
            </Bullet>
          </Section>

          <Section title="4. DATA STORAGE AND LOCALISATION">
            <Bullet>
              <Bold>4.1 All personal data</Bold> is stored exclusively on servers located within India, in compliance
              with the DPDP Act, 2023, and RBI&apos;s data localisation directives.
            </Bullet>
            <Bullet>
              <Bold>4.2 Primary storage:</Bold> User data, order records, and transaction history are stored in encrypted{' '}
              <Bold>PostgreSQL databases</Bold> hosted on cloud infrastructure within India. Firebase (asia‑south1 / Mumbai
              region) is used for real-time communication, push notifications, and authentication only. Prescription images
              are stored on Cloudinary (India region). All data is encrypted at rest using AES‑256 and in transit using TLS 1.3.<br /><br />
              <Bold>Authentication Note:</Bold> FlashMed uses SMS OTP-based authentication exclusively. No user-chosen
              passwords are created or stored. OTPs are hashed with bcrypt and invalidated immediately after use or after 10 minutes.
            </Bullet>
            <Bullet>
              <Bold>4.3 Data Retention Schedule:</Bold><br />
              • Order data: 7 years (statutory requirement)<br />
              • Account data: Until deletion request is processed<br />
              • OTP records: Invalidated and deleted within 10 minutes of issuance (or immediately upon use)<br />
              • Location data: Deleted within 24 hours of order completion/SOS closure<br />
              • Prescription images: Deleted 90 days after order completion, unless needed for dispute resolution<br />
              • Doczy conversation sessions: Stored on device only, auto-deleted after 24 hours<br />
              • Search AI query cache: Stored on device, expires after 24 hours; backend Redis cache expires after 24 hours<br />
              • Crash logs: 90 days
            </Bullet>
            <Bullet>
              <Bold>4.4 Cross‑border transfer — AI:</Bold> Search query text and Doczy conversation context are
              forwarded to DeepSeek AI servers, which may be located outside India, solely to generate AI responses.
              This cross-border transfer involves only anonymised, non-personally-identifiable query text and conversation
              context. No personal data (name, phone, address, health records, prescriptions) is transferred cross-border.
              This transfer is necessary for the AI features to function and is conducted with appropriate contractual safeguards.
            </Bullet>
          </Section>

          <Section title="5. DATA SHARING — LIMITED AND PURPOSEFUL">
            <Bullet><Bold>5.1 Pharmacy Partners:</Bold> Name, delivery address, prescription image, contact number – solely for order fulfilment. They are contractually bound to use this data only for that purpose.</Bullet>
            <Bullet><Bold>5.2 Delivery Partners:</Bold> Name, address, contact number – only for the specific delivery. They are prohibited from retaining or reusing this data.</Bullet>
            <Bullet><Bold>5.3 Lab Partners:</Bold> Name, contact, address (for home collection), test requirements – for the booked service only.</Bullet>
            <Bullet><Bold>5.4 Payment Processors (Cashfree):</Bold> Only payment amount and transaction metadata; <Bold>never</Bold> prescription or health data.</Bullet>
            <Bullet>
              <Bold>5.5 DeepSeek AI (via FlashMed Backend Proxy):</Bold> Only anonymised query text (Search) or
              conversation message text and anonymous context (Doczy), as described in Section 2A. No personally
              identifiable information — no name, no mobile number, no address, no prescription images, no health
              records — is shared with DeepSeek. The FlashMed backend acts as a strict data gatekeeper between
              your device and DeepSeek.
            </Bullet>
            <Bullet><Bold>5.6 Government Authorities:</Bold> Disclosure only when required by a legally valid order under Indian law.</Bullet>
            <Bullet><Bold>5.7 No commercial disclosure:</Bold> Prescriptions, health history, blood type, medical information, or AI interaction data will never be shared with third‑party marketers.</Bullet>
          </Section>

          <Section title="6. YOUR RIGHTS UNDER DPDP ACT 2023">
            <Bullet>As a data principal under the Digital Personal Data Protection Act, 2023, you have the right to:</Bullet>
            <Bullet><Bold>6.1 Access</Bold> – Obtain a copy of your personal data held by FlashMed™.</Bullet>
            <Bullet><Bold>6.2 Correction</Bold> – Correct inaccurate or misleading data.</Bullet>
            <Bullet><Bold>6.3 Erasure</Bold> – Request deletion of your personal data (subject to statutory retention requirements).</Bullet>
            <Bullet><Bold>6.4 Grievance Redressal</Bold> – File a complaint with our Grievance Officer.</Bullet>
            <Bullet><Bold>6.5 Nomination</Bold> – Nominate an individual to exercise rights on your behalf.</Bullet>
            <Bullet><Bold>6.6 Opt-Out of AI Features</Bold> – You may choose not to use the AI Search or Doczy features at any time. Core Platform services remain fully available without AI. To clear Doczy session data from your device, clear the app&apos;s storage from your device settings.</Bullet>
            <Bullet><Bold>6.7 How to exercise:</Bold> Email support@flashmed.in with subject &quot;DPDP Rights Request – [Your Phone Number]&quot;. We will respond within 30 days.</Bullet>
          </Section>

          <Section title="7. CHILDREN'S PRIVACY">
            <Bullet>FlashMed services are <Bold>not directed at persons under 18</Bold>. If we inadvertently collect data from a minor, we will delete it within 72 hours of discovery. AI-powered features (Search AI and Doczy) are strictly not available to users under 18.</Bullet>
          </Section>

          <Section title="8. COOKIES AND TRACKING">
            <Bullet>Our app does not use traditional cookies. We use Firebase Analytics for anonymised, aggregated usage statistics — you can disable analytics tracking in your device settings. Doczy conversation sessions and Search AI query results are cached on your device using AsyncStorage (not cookies) and auto-expire within 24 hours.</Bullet>
          </Section>

          <Section title="9. DATA BREACH NOTIFICATION">
            <Bullet>In case of a personal data breach, we will notify the Data Protection Board of India and all affected users within 72 hours, as required by Rule 9 of the DPDP Rules, 2025.</Bullet>
          </Section>

          <Section title="10. GRIEVANCE OFFICER — PRIVACY">
            <Bullet><Bold>Name:</Bold> Nahid Hasan</Bullet>
            <Bullet><Bold>Designation:</Bold> Director, Chairman &amp; CEO, Flashverse Labs Private Limited</Bullet>
            <Bullet><Bold>Email:</Bold> support@flashmed.in</Bullet>
            <Bullet><Bold>Phone:</Bold> +91 9144150105</Bullet>
            <Bullet><Bold>Address:</Bold> 12 Md Asfaque Akhtar, New Dakbanglow Bus Stand, Dhuliyan, Murshidabad, West Bengal — 742202</Bullet>
            <Bullet><Bold>Response Time:</Bold> Acknowledgment within 24 hours; resolution aimed within 7 days.</Bullet>
          </Section>

          <Section title="11. CHANGES TO THIS POLICY">
            <Bullet>We may update this Privacy Policy from time to time. Material changes (including changes to how AI features process data, or changes in third-party AI providers such as DeepSeek) will be notified via in-app notification at least 7 days before they take effect. The latest version is always available at flashmed.in/privacy-policy.</Bullet>
          </Section>

        </div>

        <div style={{ textAlign: 'center', marginTop: 32 }}>
          <a href="/" style={{ color: '#1a6bcc', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Back to Home</a>
        </div>
      </div>
    </div>
  );
}

