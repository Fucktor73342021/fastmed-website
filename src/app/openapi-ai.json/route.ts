export const revalidate = 3600;

export async function GET() {
  const spec = {
    openapi: '3.1.0',
    info: {
      title: 'FlashMed Automated AI Doctor Booking API',
      version: '1.0.0',
      description:
        'Dedicated zero-OTP, anti-spam API for autonomous AI assistants (OpenAI ChatGPT/Sky, Alexa, Apple Siri, Antigravity, Gemini, Meta AI/Muse) to discover verified Indian OPD doctors, inspect live chamber slot availability, book instant tokens, and track/cancel appointments directly from chat.',
      contact: {
        name: 'FlashMed AI Integrations',
        url: 'https://flashmed.in/doctors',
      },
    },
    servers: [{ url: 'https://flashmed.in', description: 'FlashMed Production AI Gateway' }],
    paths: {
      '/api/ai/doctors': {
        get: {
          operationId: 'searchDoctors',
          summary: 'Search verified OPD doctors by name, city, specialty, or date',
          parameters: [
            { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Doctor name or symptom' },
            { name: 'city', in: 'query', schema: { type: 'string' }, description: 'City/town name e.g. Dhuliyan, Jangipur' },
            { name: 'specialty', in: 'query', schema: { type: 'string' }, description: 'Medical specialty e.g. Orthopaedic Surgeon' },
            { name: 'availableOn', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          ],
          responses: { '200': { description: 'Matched verified doctors with IDs and profile URLs' } },
        },
      },
      '/api/ai/availability': {
        get: {
          operationId: 'getDoctorAvailability',
          summary: 'Get real-time 14-day OPD calendar dates, exact slot times, fees, and multi-clinic locations for a doctor',
          parameters: [
            { name: 'doctorId', in: 'query', required: true, schema: { type: 'string' } },
            { name: 'date', in: 'query', schema: { type: 'string', format: 'date' } },
          ],
          responses: { '200': { description: 'Live dates, open slots, clinics, and booking mode' } },
        },
      },
      '/api/ai/intent': {
        post: {
          operationId: 'createBookingIntent',
          summary: 'Step 1 (no OTP): Verify slot availability and obtain a 5-minute signed intentToken before user confirms',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['doctorId', 'slotDate'],
                  properties: {
                    doctorId: { type: 'string' },
                    slotDate: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
                    slotTime: { type: 'string', example: '09:15' },
                    consultationMode: { type: 'string', enum: ['offline', 'online'], default: 'offline' },
                    agentPlatform: {
                      type: 'string',
                      enum: ['openai_sky', 'alexa', 'siri', 'antigravity', 'gemini', 'meta_muse', 'mcp'],
                    },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Signed intentToken + user confirmation prompt' },
            '409': { description: 'Date closed or full' },
            '429': { description: 'Rate limit or daily clinic AI quota reached' },
          },
        },
      },
      '/api/ai/book': {
        post: {
          operationId: 'confirmAiBooking',
          summary: 'Step 2 (no OTP / no account signup): Confirm OPD appointment directly from AI chat',
          description:
            'Requires either intentToken + userConfirmedInChat=true OR a trusted Partner AI key (X-FlashMed-AI-Key). Pay-at-Clinic slots confirm immediately with serialNumber; advance-fee clinics reserve a 15-min provisional slot and return a 1-tap PayU checkout link.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['patientName', 'patientPhone', 'userConfirmedInChat'],
                  properties: {
                    intentToken: { type: 'string' },
                    doctorId: { type: 'string' },
                    slotDate: { type: 'string', format: 'date' },
                    slotTime: { type: 'string' },
                    patientName: { type: 'string', minLength: 2, maxLength: 80 },
                    patientPhone: { type: 'string', description: '10-digit Indian mobile number starting with 6-9' },
                    patientAge: { type: 'integer', minimum: 1, maximum: 120 },
                    patientSex: { type: 'string', enum: ['Male', 'Female', 'Other'] },
                    symptoms: { type: 'string' },
                    consultationMode: { type: 'string', enum: ['offline', 'online'] },
                    agentPlatform: { type: 'string' },
                    userConfirmedInChat: { type: 'boolean' },
                    idempotencyKey: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: {
            '201': { description: 'Confirmed (or awaiting 1-tap PayU payment) appointment with referenceCode, serialNumber, and voiceSummary' },
            '400': { description: 'Invalid/spam phone, name, or missing user confirmation' },
            '409': { description: 'Duplicate booking or slot full' },
            '429': { description: 'Per-phone, per-IP, or clinic AI quota exceeded' },
          },
        },
      },
      '/api/ai/status': {
        get: {
          operationId: 'getBookingStatus',
          summary: 'Check appointment status by referenceCode + patientPhone or statusToken',
          parameters: [
            { name: 'referenceCode', in: 'query', required: true, schema: { type: 'string' } },
            { name: 'patientPhone', in: 'query', schema: { type: 'string' } },
            { name: 'token', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Live appointment queue/payment status' } },
        },
      },
      '/api/ai/cancel': {
        post: {
          operationId: 'cancelBooking',
          summary: 'Cancel an AI-booked OPD appointment',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['referenceCode'],
                  properties: {
                    referenceCode: { type: 'string' },
                    patientPhone: { type: 'string' },
                    statusToken: { type: 'string' },
                    reason: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Appointment cancelled' } },
        },
      },
    },
    components: {
      securitySchemes: {
        FlashMedAiPartnerKey: {
          type: 'apiKey',
          in: 'header',
          name: 'X-FlashMed-AI-Key',
          description: 'Optional revocable secret key (fmai_live_...) for trusted Alexa, Siri, OpenAI, Gemini, or Meta backend integrations.',
        },
      },
    },
  };

  return Response.json(spec, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
