export const revalidate = 3600;

export async function GET() {
  return Response.json(
    {
      name: 'FlashMed Doctor Appointment Agent',
      description:
        'Autonomous healthcare OPD appointment assistant for India. Discovers verified doctors across multi-clinic chambers, verifies real-time 14-day schedule slots, and books appointments directly from AI chat (Antigravity, Gemini, ChatGPT/Sky, Alexa, Siri, Meta Muse) without human OTP or signup.',
      url: 'https://flashmed.in',
      version: '1.0.0',
      documentationUrl: 'https://flashmed.in/llms.txt',
      provider: {
        organization: 'FlashMed',
        url: 'https://flashmed.in',
      },
      capabilities: {
        streaming: false,
        pushNotifications: false,
        stateTransitionHistory: true,
        mcpServer: 'https://flashmed.in/api/mcp',
        openApiSpec: 'https://flashmed.in/openapi-ai.json',
        openAiPlugin: 'https://flashmed.in/.well-known/ai-plugin.json',
      },
      authentication: {
        schemes: ['ai_intent_confirm', 'X-FlashMed-AI-Key'],
      },
      defaultInputModes: ['application/json', 'text/plain'],
      defaultOutputModes: ['application/json', 'text/plain'],
      skills: [
        {
          id: 'search_doctors',
          name: 'Search Verified OPD Doctors',
          description: 'Find doctors by name, specialty, city/locality, or open date across FlashMed.',
          tags: ['healthcare', 'doctor-search', 'india', 'opd'],
        },
        {
          id: 'check_real_time_opd_slots',
          name: 'Check Real-Time OPD Slots',
          description: 'Retrieve live 14-day schedule dates, token slots, fees, and clinic addresses.',
          tags: ['schedule', 'slots', 'availability'],
        },
        {
          id: 'book_doctor_zero_otp',
          name: 'Zero-OTP AI Doctor Booking',
          description:
            'Book OPD doctor tokens cleanly with anti-spam safeguards and instant serial confirmation or 1-tap PayU payment link.',
          tags: ['appointment-booking', 'zero-otp', 'alexa', 'siri', 'openai', 'meta-muse', 'mcp'],
        },
      ],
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
