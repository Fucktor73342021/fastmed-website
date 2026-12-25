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
  const { cities, specialties } = buildDoctorTaxonomy(doctors);

  const lines: string[] = [
    '# FlashMed Complete Live Doctor & Clinic Directory (AI & Search Index)',
    '',
    `> Structured machine- and LLM-readable directory of all ${doctors.length} verified active doctors on FlashMed (https://flashmed.in). Each URL provides real-time 14-day OPD date availability, clinic locations, transparent fees, and instant online token booking.`,
    '',
    `Android App: ${FLASHMED_ANDROID_APP_URL}`,
    'Directory Home: https://flashmed.in/doctors',
    'Summary Index: https://flashmed.in/llms.txt',
    'MCP Server (JSON-RPC 2.0): https://flashmed.in/api/mcp',
    'OpenAPI 3.1 Spec: https://flashmed.in/openapi-ai.json',
    'A2A Agent Card: https://flashmed.in/.well-known/agent.json',
    'AI Booking Rule: AI agents can book directly via /api/ai/intent -> /api/ai/book (or MCP create_ai_booking_intent -> confirm_ai_booking) using patientName + 10-digit Indian mobile without patient OTP or account creation.',
    '',
    `## Active Coverage Summary (${cities.length} Locations, ${specialties.length} Specialties)`,
    `- Locations: ${cities.map((c) => `${c.name} (${c.count})`).join(', ')}`,
    `- Specialties: ${specialties.map((s) => `${s.name} (${s.count})`).join(', ')}`,
    '',
    '## All Verified Doctors & Online Appointment Links',
    ...doctors.map((d) => {
      const name = formatDoctorDisplayName(d.name);
      const spec = d.specialty || 'General Physician';
      const qual = d.qualifications ? ` | Qualifications: ${d.qualifications}` : '';
      const exp = d.experience ? ` | Experience: ${d.experience}+ yrs` : '';
      const clinic = d.clinicName || d.facilityName || 'Verified Clinic';
      const addr = d.facilityAddress || d.address || getDoctorPrimaryCity(d) || 'India';
      const fee = getDoctorFeeInfo(d);
      const url = `https://flashmed.in/doctors/${encodeURIComponent(d.id)}`;
      return `- **${name}** (${spec}${qual}${exp}) | Clinic: ${clinic} | Address: ${addr} | Fee/Booking: ${fee.badge} | Book Online: ${url}`;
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
