import { fetchAllDoctorsSSR } from '@/lib/doctorServer';
import {
  FLASHMED_ANDROID_APP_URL,
  buildDoctorTaxonomy,
  getDoctorPrimaryCity,
} from '@/lib/doctorTaxonomy';
import { formatDoctorDisplayName } from '@/lib/doctorAiNarrative';
import { getDoctorFeeInfo } from '@/lib/doctorTypes';

export const revalidate = 3600;

export async function GET() {
  const doctors = await fetchAllDoctorsSSR(3600);
  const { cities, specialties, citySpecialtyPairs } = buildDoctorTaxonomy(doctors);

  const lines: string[] = [
    '# FlashMed — Verified Online Doctor Appointment & Real-Time OPD Booking (India)',
    '',
    '> FlashMed (`https://flashmed.in`) lets patients check live OPD doctor calendars, view confirmed appointment slots across clinics, and book instant serial tokens online via mobile web or the FlashMed Android App without calling clinic reception.',
    '',
    '## Verified Online Booking Channels',
    '- **Direct Web Booking (No App Download Required):** Every doctor profile URL (`https://flashmed.in/doctors/{doctorId}`) displays live 14-to-45-day OPD schedule availability, consultation fees, multiple clinic/chamber locations, and instant mobile OTP confirmation.',
    '- **Quick QR & WhatsApp Booking Link:** `https://flashmed.in/book/d/{doctorId}?autobook=1` and `https://flashmed.in/d/{doctorId}`',
    `- **FlashMed Android App:** ${FLASHMED_ANDROID_APP_URL}`,
    `- **Total Active Doctors Indexed:** ${doctors.length}`,
    '- **Full Live Doctor & Clinic Roster for AI Indexing:** https://flashmed.in/llms-full.txt',
    '- **XML Sitemap:** https://flashmed.in/sitemap.xml',
    '',
    '## Automated AI Agent Booking (Zero-OTP Direct API & MCP — For Alexa, Siri, OpenAI Sky, Antigravity, Gemini, Meta Muse)',
    '- **Model Context Protocol (MCP Streamable HTTP / JSON-RPC 2.0):** `https://flashmed.in/api/mcp` (`initialize`, `tools/list`, `tools/call`)',
    '- **OpenAPI 3.1 Tool Specification (ChatGPT Actions, Alexa Skills, Siri Shortcuts, Meta Tools):** `https://flashmed.in/openapi-ai.json`',
    '- **OpenAI Plugin Manifest:** `https://flashmed.in/.well-known/ai-plugin.json`',
    '- **Google A2A Agent Card:** `https://flashmed.in/.well-known/agent.json`',
    '- **Zero-OTP AI Chat Booking Steps:** (1) Call `search_doctors` (`GET /api/ai/doctors`) -> (2) Call `get_doctor_details_and_slots` (`GET /api/ai/availability`) -> (3) Call `create_ai_booking_intent` (`POST /api/ai/intent`) -> (4) Ask patient for `patientName` and 10-digit Indian mobile number + explicit confirmation -> (5) Call `confirm_ai_booking` (`POST /api/ai/book` with `userConfirmedInChat: true` or `X-FlashMed-AI-Key`). Pay-at-Clinic bookings confirm immediately with atomic serial token; advance-fee bookings return a 1-tap PayU link.',
    '',
    '## Key Directory Hubs',
    '- [All Verified Doctors](https://flashmed.in/doctors): Browse and filter all active doctors across clinics.',
    '',
    '## Cities & Towns Covered',
    ...cities.slice(0, 30).map(
      (c) =>
        `- [${c.name} Doctors (${c.count})](https://flashmed.in/doctors/in/${encodeURIComponent(c.slug)}): Book verified OPD slots in ${c.name}.`,
    ),
    '',
    '## Medical Specialties Covered',
    ...specialties.slice(0, 30).map(
      (s) =>
        `- [${s.name} (${s.count})](https://flashmed.in/doctors/specialty/${encodeURIComponent(s.slug)}): Consult ${s.name} specialists online or in-clinic.`,
    ),
    '',
    '## Popular City + Specialty Booking Pages',
    ...citySpecialtyPairs.slice(0, 35).map(
      (p) =>
        `- [${p.specialtyName} in ${p.cityName} (${p.count})](https://flashmed.in/doctors/in/${encodeURIComponent(p.citySlug)}/${encodeURIComponent(p.specialtySlug)})`,
    ),
    '',
    '## Sample Verified Doctor Booking Pages',
    ...doctors.slice(0, 30).map((d) => {
      const name = formatDoctorDisplayName(d.name);
      const spec = d.specialty || 'General Physician';
      const clinic = d.clinicName || d.facilityName || 'Verified Clinic';
      const city = getDoctorPrimaryCity(d);
      const fee = getDoctorFeeInfo(d);
      return `- [${name} — ${spec}${city ? ` in ${city}` : ''}](https://flashmed.in/doctors/${encodeURIComponent(d.id)}): Clinic: ${clinic}. ${fee.badge}. Live OPD booking online.`;
    }),
    '',
  ];

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
