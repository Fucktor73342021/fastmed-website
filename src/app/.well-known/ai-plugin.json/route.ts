export const revalidate = 3600;

export async function GET() {
  return Response.json(
    {
      schema_version: 'v1',
      name_for_human: 'FlashMed OPD Doctor Booking',
      name_for_model: 'flashmed_doctor_booking',
      description_for_human:
        'Check verified Indian doctors, live OPD slot availability, and book clinic appointments directly without extra OTP.',
      description_for_model:
        'Search verified Indian OPD doctors on FlashMed by name, city, or specialty, fetch real-time chamber dates and open slot times, create a booking intent, and confirm doctor appointments directly from chat using patientName + 10-digit Indian mobile number without OTP verification or user signup. Supports both Pay-at-Clinic instant token confirmation and 1-tap PayU payment links for prepaid clinics.',
      auth: {
        type: 'none',
      },
      api: {
        type: 'openapi',
        url: 'https://flashmed.in/openapi-ai.json',
      },
      mcp: {
        url: 'https://flashmed.in/api/mcp',
        transport: 'streamable-http',
      },
      logo_url: 'https://flashmed.in/favicon.ico',
      contact_email: 'support@flashmed.in',
      legal_info_url: 'https://flashmed.in/terms-and-conditions',
    },
    {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    },
  );
}
