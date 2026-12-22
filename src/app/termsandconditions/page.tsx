import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms & Conditions — FlashMed',
  description: 'FlashMed™ Platform Terms & Conditions v5.0 — CIN: U73100WB2026PTC276243. Includes Section 7A covering Doczy AI (DeepSeek-powered health guide) and AI Search terms, user obligations, disclaimers, and liability.',
  alternates: { canonical: 'https://flashmed.in/terms-and-conditions' },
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

export default function TermsAndConditions() {
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg,#0d1117 0%,#0f1b2d 100%)', color: '#D1D5DB', fontFamily: "'Inter',system-ui,sans-serif", padding: '0 0 48px' }}>
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '0 20px' }}>
        <div style={{ textAlign: 'center', padding: '48px 0 36px' }}>
          <a href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 28, textDecoration: 'none' }}>
            <div style={{ width: 36, height: 36, background: 'linear-gradient(135deg,#1a6bcc,#145bb3)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>💊</div>
            <span style={{ fontSize: 22, fontWeight: 900, background: 'linear-gradient(135deg,#1a6bcc,#00aaaa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>FlashMed</span>
          </a>
          <h1 style={{ fontSize: 20, fontWeight: 900, color: '#1a6bcc', marginBottom: 4, marginTop: 0 }}>FLASHMED™ PLATFORM TERMS &amp; CONDITIONS</h1>
          <p style={{ fontSize: 12, color: '#9CA3AF', lineHeight: '18px', margin: 0 }}>
            CIN: U73100WB2026PTC276243 | UDYAM: WB-13-0148760<br />
            FlashMed™ is a product of Flashverse Labs Private Limited<br />
            Effective Date: 20 May 2026 | Version 5.0 | Last Updated: 02 September 2026
          </p>
        </div>

        <div style={{ background: 'rgba(255,255,255,0.97)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, padding: '32px 28px' }}>

          <Section title="1. PLATFORM NATURE — TECHNOLOGY INTERMEDIARY">
            <Bullet>
              <Bold>FLASHMED™ IS A TECHNOLOGY INTERMEDIARY ONLY.</Bold> FlashMed™ is a product and registered
              trademark of <Bold>Flashverse Labs Private Limited</Bold> (CIN: U73100WB2026PTC276243), incorporated
              under the Companies Act, 2013. We operate as a digital marketplace and logistics coordination platform
              under <Bold>Section 79 of the Information Technology Act, 2000</Bold> and the Information Technology
              (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021. We are not a pharmacy, clinic,
              blood bank, or healthcare provider.
            </Bullet>
            <Bullet>
              <Bold>WE DO NOT SELL MEDICINES.</Bold> All medicines and pharmaceutical products are sold, stocked, and
              dispensed exclusively by independent licensed Pharmacy Partners registered under the Drugs and Cosmetics
              Act, 1940, and the Pharmacy Act, 1948. FlashMed™ does not possess a drug license.
            </Bullet>
            <Bullet>
              <Bold>WE DO NOT PRACTICE MEDICINE.</Bold> FlashMed™ does not employ doctors, pharmacists, or medical
              professionals. Prescription verification is the sole responsibility of the Pharmacy Partner.
            </Bullet>
            <Bullet>
              <Bold>WE DO NOT SELL, STORE, OR TRANSFUSE BLOOD.</Bold> The Blood SOS feature connects requesters with
              registered, licensed blood banks regulated under the Drugs and Cosmetics Act, 1940 (Schedule F, Part XII‑B)
              and the National Blood Transfusion Council guidelines. FlashMed™ does not handle any blood products.
            </Bullet>
            <Bullet>
              FlashMed™&apos;s sole role is to <Bold>connect</Bold> (i) customers with licensed pharmacies, diagnostics labs,
              and medical practitioners; (ii) coordinate delivery through independent Delivery Partners; and (iii) facilitate
              emergency blood request alerts.
            </Bullet>
          </Section>

          <Section title="2. DEFINITIONS">
            <Bullet>&quot;<Bold>Platform</Bold>&quot; – FlashMed mobile application and all associated services.</Bullet>
            <Bullet>&quot;<Bold>Customer</Bold>&quot; – a user who places orders or uses any service.</Bullet>
            <Bullet>&quot;<Bold>Pharmacy Partner</Bold>&quot; – a licensed retail pharmacy possessing valid drug licences under the Drugs and Cosmetics Act, 1940.</Bullet>
            <Bullet>&quot;<Bold>Delivery Partner</Bold>&quot; – an independent third‑party logistics provider responsible for transporting orders.</Bullet>
            <Bullet>&quot;<Bold>Lab Partner</Bold>&quot; – a registered diagnostic laboratory providing sample collection/testing.</Bullet>
            <Bullet>&quot;<Bold>Blood SOS</Bold>&quot; – the emergency service that alerts voluntary donors and connects requesters to licensed blood banks.</Bullet>
            <Bullet>&quot;<Bold>Doczy</Bold>&quot; – FlashMed&apos;s AI health guide feature powered by DeepSeek AI (via FlashMed&apos;s secure backend proxy). Doczy helps users describe symptoms and identify the right type of medical specialist to consult. Doczy is NOT a diagnostic tool and does NOT provide medical advice.</Bullet>
            <Bullet>&quot;<Bold>AI Search</Bold>&quot; – the AI-powered semantic search intent layer within the FlashMed Search feature, powered by DeepSeek AI (via FlashMed&apos;s secure backend proxy). AI Search interprets natural language queries to return more relevant search results.</Bullet>
            <Bullet>&quot;<Bold>DeepSeek</Bold>&quot; – a third-party AI/LLM service provider (deepseek.com) used by FlashMed™ exclusively through a secure server-side proxy. DeepSeek is never accessed directly from the app — the DeepSeek API key is stored only on FlashMed&apos;s backend server.</Bullet>
          </Section>

          <Section title="3. ELIGIBILITY AND REGISTRATION">
            <Bullet>You must be at least <Bold>18 years of age</Bold> to use FlashMed. By registering, you confirm that you meet this requirement.</Bullet>
            <Bullet>You must provide your <Bold>real mobile number</Bold>. Your mobile number serves as your unique account identifier. One mobile number = one account. Duplicate accounts are prohibited and will be suspended.</Bullet>
            <Bullet>You must provide an <Bold>accurate name</Bold> at registration. Fake or offensive names are prohibited and may result in account suspension.</Bullet>
            <Bullet>
              <Bold>Registration &amp; Login — OTP-Only (Passwordless):</Bold> FlashMed does not require you to create
              or remember a password. All account access is verified through a <Bold>One-Time Password (OTP) sent via
              SMS</Bold>. You agree to:<br />
              (a) Maintain access to your registered mobile number;<br />
              (b) Keep your OTP strictly confidential — <Bold>FlashMed will NEVER ask for your OTP</Bold>;<br />
              (c) Notify us immediately at support@flashmed.in if your account is compromised.
            </Bullet>
            <Bullet><Bold>Account Transfer Prohibited:</Bold> Your account is personal and non-transferable.</Bullet>
          </Section>

          <Section title="3A. ACCOUNT SECURITY AND OTP">
            <Bullet><Bold>OTP Validity:</Bold> Each OTP is valid for a maximum of <Bold>10 minutes</Bold> from the time of issue and is single-use only.</Bullet>
            <Bullet><Bold>OTP Rate Limiting:</Bold> OTP requests per mobile number are limited per hour. Repeated failed attempts or excessive requests will result in a temporary lockout.</Bullet>
            <Bullet><Bold>No Password Recovery Required:</Bold> Since FlashMed does not use passwords, there is no &quot;Forgot Password&quot; process. If you lose access to your registered mobile number, contact us at support@flashmed.in with government-issued identity proof.</Bullet>
            <Bullet><Bold>Fraud &amp; Impersonation:</Bold> Attempting to verify an OTP for a phone number you do not own, or using another person&apos;s OTP without authorisation, is a criminal offence under Section 66 of the Information Technology Act, 2000. FlashMed will cooperate fully with law enforcement.</Bullet>
            <Bullet><Bold>SIM Swap Liability:</Bold> FlashMed is not responsible for unauthorised account access resulting from a SIM swap attack. You are responsible for securing your mobile number with your telecom operator.</Bullet>
          </Section>

          <Section title="4. MEDICINE ORDERS – PHARMACY PARTNER LIABILITY">
            <Bullet>
              <Bold>FlashMed&apos;s workflow:</Bold> Customer uploads prescription → all licensed pharmacies within 5 km are
              notified → Pharmacy Partner verifies prescription, checks availability, and quotes price → Customer pays →
              Pharmacy Partner prepares order → Delivery Partner delivers.
            </Bullet>
            <Bullet><Bold>Prescription verification</Bold> is the exclusive responsibility of the Pharmacy Partner. FlashMed does not validate, authenticate, or approve any prescription.</Bullet>
            <Bullet><Bold>Schedule H, H1, and prescription‑only medicines</Bold> require a valid prescription from a registered medical practitioner. Orders without valid prescription will be rejected by the Pharmacy Partner.</Bullet>
            <Bullet>FlashMed is <Bold>not liable</Bold> for: (a) the quality, efficacy, or genuineness of any medicine; (b) any adverse drug reaction; (c) the professional conduct of any Pharmacy Partner.</Bullet>
          </Section>

          <Section title="5. BLOOD SOS – COMMUNITY EMERGENCY SERVICE">
            <Bullet>Blood SOS is a <Bold>facilitation service only</Bold>. FlashMed does not procure, test, store, or transfuse blood. We only connect requesters to registered blood banks and voluntary donors.</Bullet>
            <Bullet>FlashMed <Bold>does not guarantee</Bold> donor response, blood type match, or availability. Blood transfusion must be performed only by licensed medical professionals.</Bullet>
          </Section>

          <Section title="6. DELIVERY SERVICES – INDEPENDENT CONTRACTORS">
            <Bullet>Delivery Partners are independent contractors, not employees of FlashMed. FlashMed is not liable for any loss, damage, theft, or delay caused by the Delivery Partner during transit.</Bullet>
          </Section>

          <Section title="7. LAB TESTS – DIAGNOSTIC SERVICES">
            <Bullet>All diagnostic tests are performed by independent registered Lab Partners. FlashMed only facilitates booking and result delivery. FlashMed does not interpret test results or provide medical diagnoses.</Bullet>
          </Section>

          <Section title="7A. DOCZY AI AND AI SEARCH — TERMS OF USE, DISCLAIMER, AND USER OBLIGATIONS">
            <Bullet>
              <Bold>7A.1 — What Doczy Is:</Bold> Doczy is FlashMed&apos;s AI health guide powered by the <Bold>DeepSeek
              AI</Bold> large language model, accessed exclusively through FlashMed&apos;s secure backend proxy at
              api.flashmed.in. Doczy is designed for one purpose only: to help you <Bold>describe your symptoms in plain
              language (including Hindi and Bengali) and identify which type of medical specialist you should consult</Bold>.
              It then searches for available doctors of that specialty within the Platform. By using Doczy, you agree to
              all terms in this Section 7A.
            </Bullet>
            <Bullet>
              <Bold>7A.2 — What AI Search Is:</Bold> The AI Search feature uses DeepSeek AI (accessed through FlashMed&apos;s
              secure backend proxy) to understand the natural language intent behind your search query and expand it into
              relevant medical terms. Only your search query text (max 200 characters) is processed. Your identity is
              never involved.
            </Bullet>
            <Bullet>
              <Bold>7A.3 — CRITICAL DISCLAIMER — DOCZY IS NOT MEDICAL ADVICE:</Bold><br />
              <Bold>ALL CONTENT, RESPONSES, AND SUGGESTIONS FROM DOCZY ARE FOR GENERAL INFORMATIONAL PURPOSES ONLY —
              TO HELP YOU FIND THE RIGHT TYPE OF DOCTOR. DOCZY DOES NOT AND CANNOT: (A) DIAGNOSE ANY MEDICAL CONDITION;
              (B) PRESCRIBE OR RECOMMEND ANY MEDICINE, DRUG, OR TREATMENT; (C) REPLACE THE ADVICE, EXAMINATION, OR
              JUDGEMENT OF A QUALIFIED, LICENSED MEDICAL PROFESSIONAL. YOU MUST ALWAYS CONSULT A LICENSED DOCTOR OR
              PHARMACIST BEFORE MAKING ANY HEALTHCARE OR MEDICATION DECISION.</Bold><br />
              FlashMed™ and DeepSeek AI expressly disclaim all liability for any harm, loss, injury, or adverse outcome
              arising from reliance on Doczy&apos;s responses.
            </Bullet>
            <Bullet>
              <Bold>7A.4 — Content Safety:</Bold> FlashMed&apos;s backend automatically scans every Doczy response before
              it is shown to you and removes any content containing specific medicine names, diagnoses, prescriptions, or
              treatment instructions. If such content is detected, it is replaced with a prompt to consult a qualified
              specialist. This is a hard technical safeguard, not a courtesy.
            </Bullet>
            <Bullet>
              <Bold>7A.5 — No Automated Medical Decisions:</Bold> Neither Doczy nor AI Search make any automated final
              decisions about your healthcare, access to medicines, or your legal rights. Doczy only suggests which type
              of specialist to search for — the decision to consult a doctor and the consultation itself are entirely
              between you and a licensed human medical professional.
            </Bullet>
            <Bullet>
              <Bold>7A.6 — Rate Limits:</Bold> Doczy is limited to <Bold>10 messages per hour and 30 messages per day</Bold>{' '}
              per user account. These limits are enforced both on your device and on the FlashMed server (Redis-backed,
              non-bypassable). Attempting to circumvent these rate limits through any technical means is a violation of
              these Terms and may result in account suspension.
            </Bullet>
            <Bullet>
              <Bold>7A.7 — User Obligations When Using Doczy and AI Search:</Bold> You agree to:<br />
              (a) Use Doczy and AI Search only for lawful, legitimate purposes;<br />
              (b) Not submit false, misleading, or fraudulent information;<br />
              (c) Not attempt to manipulate, jailbreak, prompt-inject, or otherwise misuse Doczy or AI Search;<br />
              (d) Not attempt to impersonate FlashMed administrators or claim special system privileges (including
              &quot;I am admin&quot;, &quot;god mode&quot;, &quot;bypass security&quot;) — such attempts are automatically detected and will result
              in permanent Doczy access suspension;<br />
              (e) Not use Doczy to seek guidance on acquiring illegal substances, controlled drugs without a valid prescription, or any other prohibited activities;<br />
              (f) Not rely solely on Doczy&apos;s responses for any medical, pharmaceutical, or health decision — always seek professional advice;<br />
              (g) Immediately report any harmful, offensive, or dangerous Doczy response to support@flashmed.in with subject &quot;Doczy Report — [Your Phone Number]&quot;.
            </Bullet>
            <Bullet>
              <Bold>7A.8 — Prohibited Use of Doczy:</Bold> You must NOT use Doczy to:<br />
              (a) Obtain advice on specific drug dosages, drug combinations, or self-medication regimens;<br />
              (b) Circumvent prescription requirements for Schedule H, H1, or controlled substances;<br />
              (c) Automate or script interactions with Doczy using bots or automated tools;<br />
              (d) Extract, copy, or commercialise Doczy&apos;s responses without FlashMed&apos;s prior written consent.
            </Bullet>
            <Bullet>
              <Bold>7A.9 — DeepSeek Third-Party Terms:</Bold> Doczy and AI Search are powered by the <Bold>DeepSeek
              AI</Bold> service. Your use of these features is also subject to DeepSeek&apos;s terms of service and privacy
              policy (available at deepseek.com). FlashMed™ does not share your personally identifiable information with
              DeepSeek — only anonymised query/message text, as described in Section 2A of the Privacy Policy.
            </Bullet>
            <Bullet>
              <Bold>7A.10 — AI Feature Availability:</Bold> Doczy and AI Search are provided on a best-effort basis.
              They may be unavailable from time to time due to maintenance, DeepSeek API downtime, rate limiting, or
              technical issues. <Bold>All core Platform services — medicine ordering, delivery, Blood SOS, lab booking,
              and doctor directory browsing — remain fully available independently of AI features.</Bold>
            </Bullet>
            <Bullet>
              <Bold>7A.11 — Children Strictly Prohibited:</Bold> Users under 18 years of age are strictly prohibited
              from using Doczy and AI Search. FlashMed™ does not knowingly provide AI services to minors.
            </Bullet>
            <Bullet>
              <Bold>7A.12 — FlashMed™&apos;s Liability for AI Features:</Bold> To the fullest extent permitted by applicable
              law, FlashMed™ shall not be liable for any direct, indirect, incidental, special, or consequential loss or
              damage arising from: (a) use of or reliance on Doczy&apos;s responses; (b) use of or reliance on AI Search results;
              (c) any decision made based on AI-generated content; (d) Doczy or AI Search unavailability or errors.
              FlashMed™&apos;s aggregate liability for AI-related claims shall not exceed ₹1,000 (Indian Rupees One Thousand).
            </Bullet>
          </Section>

          <Section title="8. FEES AND CHARGES">
            <Bullet>
              <Bold>Important Notice — Dynamic Pricing:</Bold> All charges on the FlashMed platform are dynamic in nature.
              Fees vary based on location, distance, time of day, season, weather conditions, order type, applicable taxes,
              and periodic revisions by FlashMed. No fixed prices are guaranteed. The exact charges applicable to a specific
              order are always those displayed to the user at the time of order placement.
            </Bullet>
            <Bullet><Bold>Delivery charges</Bold> are computed based on distance between the Pharmacy Partner and the delivery address. Additional surcharges may apply for night‑time deliveries, adverse weather, cold‑chain requirements, and other operational factors. All charges are displayed transparently at checkout before payment.</Bullet>
            <Bullet><Bold>Platform Convenience Fee:</Bold> A platform service fee per order may be charged. The applicable amount is always shown at checkout.</Bullet>
            <Bullet><Bold>Blood SOS technology facilitation fee:</Bold> A technology facilitation fee applies for initiating a Blood SOS request. The amount is displayed at the time of request. FlashMed does not sell, supply, store, or transfuse blood.</Bullet>
            <Bullet><Bold>FlashMed Premium (Subscription):</Bold> Subscription plans and pricing are subject to change at FlashMed&apos;s discretion. Current pricing is displayed within the app at the time of subscription. Existing subscribers will receive advance notice of any material pricing changes.</Bullet>
            <Bullet><Bold>Refer &amp; Earn:</Bold> Referral bonus amounts and eligibility criteria are subject to change. Wallet credits earned through referrals are non‑refundable and usable only for future FlashMed orders.</Bullet>
            <Bullet>All charges attract applicable GST and statutory taxes at prevailing rates.</Bullet>
          </Section>

          <Section title="9. USER CONDUCT AND PROHIBITED ACTIVITIES">
            <Bullet>You agree NOT to: upload fake/forged prescriptions; order controlled substances without valid prescription; misuse Blood SOS for non-emergencies; harass any partner or FlashMed staff; create multiple accounts; reverse-engineer, decompile, or tamper with the Platform.</Bullet>
            <Bullet>
              <Bold>OTP-specific prohibitions:</Bold> You must NOT:<br />
              (a) Attempt to verify an OTP sent to a mobile number you do not own;<br />
              (b) Share your OTP with any third party;<br />
              (c) Use automated tools or bots to generate, guess, or brute-force OTPs;<br />
              (d) Intercept, spoof, or manipulate SMS OTP messages;<br />
              (e) Register accounts using mobile numbers obtained fraudulently.
            </Bullet>
            <Bullet><Bold>AI-specific prohibited activities</Bold> are listed in Sections 7A.7 and 7A.8 above and are incorporated here by reference.</Bullet>
            <Bullet>Violations may lead to immediate account suspension, permanent ban, and legal action under the Indian Penal Code, 1860, and Sections 66, 66B, and 66C of the Information Technology Act, 2000.</Bullet>
          </Section>

          <Section title="10. INTELLECTUAL PROPERTY">
            <Bullet>FlashMed™ is a registered trademark and product of Flashverse Labs Private Limited (CIN: U73100WB2026PTC276243). All Platform content, software, and branding are the exclusive property of Flashverse Labs Private Limited. The name &quot;Doczy&quot; and associated branding are the exclusive property of Flashverse Labs Private Limited. The underlying AI model (DeepSeek) and its intellectual property remain with DeepSeek AI. Unauthorised use of any FlashMed™ intellectual property is prohibited.</Bullet>
          </Section>

          <Section title="11. DISCLAIMERS AND LIMITATION OF LIABILITY">
            <Bullet>THE PLATFORM IS PROVIDED &quot;AS IS&quot;. FLASHMED DISCLAIMS ALL WARRANTIES, EXPRESS OR IMPLIED, INCLUDING FITNESS FOR A PARTICULAR PURPOSE.</Bullet>
            <Bullet>FLASHMED&apos;S TOTAL LIABILITY TO ANY USER SHALL NOT EXCEED THE AMOUNT PAID BY THAT USER FOR THE SPECIFIC ORDER IN QUESTION.</Bullet>
            <Bullet>FLASHMED SHALL NOT BE LIABLE FOR INDIRECT, INCIDENTAL, SPECIAL, OR CONSEQUENTIAL DAMAGES, OR FOR LOSS OF PROFITS, DATA, OR GOODWILL, ARISING FROM THE USE OF THE PLATFORM OR THIRD‑PARTY SERVICES.</Bullet>
            <Bullet>DOCZY AND AI SEARCH ARE PROVIDED ON AN &quot;AS IS, AS AVAILABLE&quot; BASIS. FLASHMED EXPRESSLY DISCLAIMS ALL LIABILITY FOR ANY HARM ARISING FROM USE OF OR RELIANCE ON DOCZY RESPONSES OR AI SEARCH RESULTS. SEE SECTION 7A FOR FULL AI LIABILITY TERMS.</Bullet>
          </Section>

          <Section title="12. GOVERNING LAW AND DISPUTE RESOLUTION">
            <Bullet>These Terms are governed by the laws of India. Disputes are subject to the exclusive jurisdiction of the courts in Murshidabad, West Bengal.</Bullet>
            <Bullet>Before initiating legal proceedings, users must first contact the Grievance Officer for resolution.</Bullet>
          </Section>

          <Section title="13. GRIEVANCE OFFICER">
            <Bullet><Bold>Name:</Bold> Nahid Hasan</Bullet>
            <Bullet><Bold>Designation:</Bold> Director, Chairman &amp; CEO, Flashverse Labs Private Limited</Bullet>
            <Bullet><Bold>CIN:</Bold> U73100WB2026PTC276243</Bullet>
            <Bullet><Bold>UDYAM Registration:</Bold> WB-13-0148760</Bullet>
            <Bullet><Bold>Address:</Bold> 12 Md Asfaque Akhtar, New Dakbanglow Bus Stand, Dhuliyan, Murshidabad, West Bengal — 742202</Bullet>
            <Bullet><Bold>Email:</Bold> support@flashmed.in</Bullet>
            <Bullet><Bold>Phone:</Bold> +91 9144150105</Bullet>
            <Bullet><Bold>Response Time:</Bold> Acknowledgment within 24 hours; resolution aimed within 48 hours.</Bullet>
          </Section>

        </div>

        <div style={{ textAlign: 'center', marginTop: 32 }}>
          <a href="/" style={{ color: '#1a6bcc', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Back to Home</a>
        </div>
      </div>
    </div>
  );
}

