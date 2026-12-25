import { NextRequest } from 'next/server';
import {
  callBackendAiBooking,
  getDoctorAvailabilityForAi,
  normalizeIndianPhone,
  searchDoctorsForAi,
  validateAiPatientName,
} from '@/lib/aiBookingGateway';
import { fetchAllDoctorsSSR } from '@/lib/doctorServer';
import { buildDoctorTaxonomy } from '@/lib/doctorTaxonomy';

export const runtime = 'nodejs';

const MCP_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-FlashMed-AI-Key, X-AI-Platform, X-Idempotency-Key, Mcp-Session-Id',
  'Cache-Control': 'no-store',
};

const MCP_TOOLS = [
  {
    name: 'search_doctors',
    description:
      'Search verified OPD doctors on FlashMed by name, city/town, medical specialty, or open date (YYYY-MM-DD). Always call this first when a user asks to find or book a doctor.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Doctor name, symptom, or clinic keyword (e.g. "Nawaz Sharif", "dentist").' },
        city: { type: 'string', description: 'City or locality name (e.g. "Dhuliyan", "Jangipur", "Kolkata", "Malda").' },
        specialty: { type: 'string', description: 'Medical specialty (e.g. "Orthopaedic Surgeon", "Dentist", "Cardiologist").' },
        availableOn: { type: 'string', description: 'Optional YYYY-MM-DD date to filter open doctors.' },
        limit: { type: 'integer', minimum: 1, maximum: 40, default: 10 },
      },
    },
  },
  {
    name: 'get_doctor_details_and_slots',
    description:
      'Get real-time OPD schedule, open dates, exact open time slots, consultation fees, bookingMode (free vs PayU advance), and all merged clinics for a doctorId.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: 'object',
      required: ['doctorId'],
      properties: {
        doctorId: { type: 'string', description: 'Verified doctor UUID/ID returned by search_doctors.' },
        date: { type: 'string', description: 'Optional YYYY-MM-DD date to inspect exact time slots.' },
      },
    },
  },
  {
    name: 'create_ai_booking_intent',
    description:
      'Step 1 of zero-OTP AI booking: validates live OPD slot availability & anti-spam capacity, and issues a short-lived signed intentToken (valid 5 min) + user confirmation prompt. Ask the patient to confirm name and 10-digit Indian mobile before calling confirm_ai_booking.',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    inputSchema: {
      type: 'object',
      required: ['doctorId', 'slotDate'],
      properties: {
        doctorId: { type: 'string' },
        slotDate: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: 'OPD date in YYYY-MM-DD.' },
        slotTime: { type: 'string', description: '24-hour HH:MM open slot time (e.g. "09:15").' },
        consultationMode: { type: 'string', enum: ['offline', 'online'], default: 'offline' },
        agentPlatform: {
          type: 'string',
          enum: ['openai_sky', 'alexa', 'siri', 'antigravity', 'gemini', 'meta_muse', 'mcp'],
          default: 'mcp',
        },
      },
    },
  },
  {
    name: 'confirm_ai_booking',
    description:
      'Step 2 of zero-OTP AI booking: atomically creates the OPD appointment without OTP or user signup. Returns referenceCode (FMAI-...), serialNumber (for Pay-at-Clinic) or 1-tap PayU paymentUrl (for advance-fee clinics), plus voiceSummary.',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: 'object',
      required: ['patientName', 'patientPhone', 'userConfirmedInChat'],
      properties: {
        intentToken: { type: 'string', description: 'Signed token from create_ai_booking_intent (optional only when authenticating via X-FlashMed-AI-Key).' },
        doctorId: { type: 'string', description: 'Optional if intentToken is passed; required for Partner API Key direct booking.' },
        slotDate: { type: 'string', description: 'YYYY-MM-DD (required if using Partner Key without intentToken).' },
        slotTime: { type: 'string', description: '24h HH:MM slot time.' },
        patientName: { type: 'string', description: 'Real full name of the patient (2-80 chars).' },
        patientPhone: { type: 'string', description: 'Valid 10-digit Indian mobile number (with or without +91).' },
        patientAge: { type: 'integer', minimum: 1, maximum: 120 },
        patientSex: { type: 'string', enum: ['Male', 'Female', 'Other'] },
        symptoms: { type: 'string', description: 'Optional brief chief complaint/symptoms.' },
        consultationMode: { type: 'string', enum: ['offline', 'online'], default: 'offline' },
        agentPlatform: { type: 'string', default: 'mcp' },
        userConfirmedInChat: { type: 'boolean', description: 'Must be true only after the patient explicitly confirmed booking in conversation.' },
        idempotencyKey: { type: 'string', description: 'Unique client retry key to prevent duplicate bookings.' },
      },
    },
  },
  {
    name: 'get_ai_booking_status',
    description: 'Check live serial token, confirmation, or PayU payment status of an AI booking using referenceCode and matching patientPhone or statusToken.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: 'object',
      required: ['referenceCode'],
      properties: {
        referenceCode: { type: 'string', description: 'Booking reference e.g. FMAI-7K2P9Q.' },
        patientPhone: { type: 'string', description: '10-digit patient mobile used at booking time.' },
        statusToken: { type: 'string', description: 'Secret statusToken returned when booking was created.' },
      },
    },
  },
  {
    name: 'cancel_ai_booking',
    description: 'Cancel an AI-booked OPD appointment using referenceCode and matching patientPhone or statusToken.',
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    inputSchema: {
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
];

function jsonRpcOk(id: unknown, result: unknown) {
  return { jsonrpc: '2.0', id: id ?? null, result };
}

function jsonRpcErr(id: unknown, code: number, message: string) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };
}

async function executeTool(
  name: string,
  args: Record<string, unknown>,
  reqHeaders: Headers,
): Promise<Record<string, unknown>> {
  switch (name) {
    case 'search_doctors':
      return searchDoctorsForAi({
        query: typeof args.query === 'string' ? args.query : undefined,
        city: typeof args.city === 'string' ? args.city : undefined,
        specialty: typeof args.specialty === 'string' ? args.specialty : undefined,
        availableOn: typeof args.availableOn === 'string' ? args.availableOn : undefined,
        limit: typeof args.limit === 'number' ? args.limit : 10,
      });

    case 'get_doctor_details_and_slots':
      return getDoctorAvailabilityForAi(
        String(args.doctorId || ''),
        typeof args.date === 'string' ? args.date : undefined,
      );

    case 'create_ai_booking_intent': {
      const doctorId = String(args.doctorId || '').trim();
      const slotDate = String(args.slotDate || '').trim();
      if (!doctorId || !/^\d{4}-\d{2}-\d{2}$/.test(slotDate)) {
        return { success: false, code: 'INVALID_PARAMS', error: 'doctorId and slotDate (YYYY-MM-DD) are required.' };
      }
      const res = await callBackendAiBooking('/api/ai-booking/intent', {
        method: 'POST',
        incomingHeaders: reqHeaders,
        fallbackDoctorId: doctorId,
        body: {
          doctorId,
          slotDate,
          slotTime: typeof args.slotTime === 'string' ? args.slotTime : undefined,
          consultationMode: args.consultationMode === 'online' ? 'online' : 'offline',
          agentPlatform: typeof args.agentPlatform === 'string' ? args.agentPlatform : 'mcp',
        },
      });
      return res.data;
    }

    case 'confirm_ai_booking': {
      const nameCheck = validateAiPatientName(args.patientName);
      if (!nameCheck.ok) return { success: false, code: nameCheck.code, error: nameCheck.error };
      const phoneCheck = normalizeIndianPhone(args.patientPhone);
      if (!phoneCheck.ok) return { success: false, code: phoneCheck.code, error: phoneCheck.error };

      const res = await callBackendAiBooking('/api/ai-booking/confirm', {
        method: 'POST',
        incomingHeaders: reqHeaders,
        fallbackDoctorId: typeof args.doctorId === 'string' ? args.doctorId : undefined,
        body: {
          ...args,
          patientName: nameCheck.name,
          patientPhone: phoneCheck.phone10,
        },
      });
      return res.data;
    }

    case 'get_ai_booking_status': {
      const cleanRef = String(args.referenceCode || '').trim().toUpperCase();
      if (!/^FMAI-[A-Z0-9]{4,12}$/.test(cleanRef)) {
        return { success: false, code: 'INVALID_REFERENCE', error: 'Valid referenceCode (FMAI-XXXXXX) is required.' };
      }
      const qs = new URLSearchParams();
      if (typeof args.patientPhone === 'string' && args.patientPhone) qs.set('patientPhone', args.patientPhone);
      if (typeof args.statusToken === 'string' && args.statusToken) qs.set('token', args.statusToken);
      const res = await callBackendAiBooking(
        `/api/ai-booking/status/${encodeURIComponent(cleanRef)}${qs.toString() ? `?${qs.toString()}` : ''}`,
        { method: 'GET', incomingHeaders: reqHeaders },
      );
      return res.data;
    }

    case 'cancel_ai_booking': {
      const cleanRef = String(args.referenceCode || '').trim().toUpperCase();
      if (!/^FMAI-[A-Z0-9]{4,12}$/.test(cleanRef)) {
        return { success: false, code: 'INVALID_REFERENCE', error: 'Valid referenceCode (FMAI-XXXXXX) is required.' };
      }
      const res = await callBackendAiBooking(`/api/ai-booking/cancel/${encodeURIComponent(cleanRef)}`, {
        method: 'POST',
        incomingHeaders: reqHeaders,
        body: {
          patientPhone: typeof args.patientPhone === 'string' ? args.patientPhone : undefined,
          statusToken: typeof args.statusToken === 'string' ? args.statusToken : undefined,
          reason: typeof args.reason === 'string' ? args.reason : undefined,
        },
      });
      return res.data;
    }

    default:
      return { success: false, code: 'UNKNOWN_TOOL', error: `Unknown MCP tool: ${name}` };
  }
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: MCP_HEADERS });
}

export async function GET() {
  return Response.json(
    {
      name: 'flashmed-doctor-booking-mcp',
      version: '1.0.0',
      protocol: 'Model Context Protocol (Streamable HTTP / JSON-RPC 2.0)',
      protocolVersion: '2025-03-26',
      endpoint: 'https://flashmed.in/api/mcp',
      openapiSpec: 'https://flashmed.in/openapi-ai.json',
      agentCard: 'https://flashmed.in/.well-known/agent.json',
      tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
    },
    { status: 200, headers: MCP_HEADERS },
  );
}

export async function POST(req: NextRequest) {
  const payload = await req.json().catch(() => null);
  if (!payload || typeof payload !== 'object') {
    return Response.json(jsonRpcErr(null, -32700, 'Invalid JSON-RPC 2.0 payload'), {
      status: 400,
      headers: MCP_HEADERS,
    });
  }

  const handleOne = async (msg: Record<string, unknown>) => {
    const id = msg.id;
    const method = String(msg.method || '');
    const params = (msg.params && typeof msg.params === 'object' ? msg.params : {}) as Record<string, unknown>;

    switch (method) {
      case 'initialize':
        return jsonRpcOk(id, {
          protocolVersion: '2025-03-26',
          serverInfo: {
            name: 'flashmed-doctor-booking-mcp',
            version: '1.0.0',
          },
          capabilities: {
            tools: { listChanged: false },
            resources: { subscribe: false, listChanged: false },
          },
          instructions:
            'FlashMed Zero-OTP AI Doctor Booking MCP. Workflow: (1) search_doctors -> (2) get_doctor_details_and_slots -> (3) create_ai_booking_intent -> confirm patientName & 10-digit Indian mobile with user -> (4) confirm_ai_booking.',
        });

      case 'notifications/initialized':
      case 'ping':
        return id !== undefined ? jsonRpcOk(id, {}) : null;

      case 'tools/list':
        return jsonRpcOk(id, { tools: MCP_TOOLS });

      case 'tools/call': {
        const toolName = String(params.name || '');
        const toolArgs = (params.arguments && typeof params.arguments === 'object'
          ? params.arguments
          : {}) as Record<string, unknown>;
        const out = await executeTool(toolName, toolArgs, req.headers);
        return jsonRpcOk(id, {
          content: [{ type: 'text', text: JSON.stringify(out, null, 2) }],
          structuredContent: out,
          isError: out.success === false,
        });
      }

      case 'resources/list':
        return jsonRpcOk(id, {
          resources: [
            {
              uri: 'flashmed://ai-booking/policy',
              name: 'FlashMed AI Booking Protocol & Anti-Spam Policy',
              mimeType: 'text/plain',
            },
            {
              uri: 'flashmed://doctors/summary',
              name: 'FlashMed Live Cities & Specialties Taxonomy',
              mimeType: 'application/json',
            },
          ],
        });

      case 'resources/read': {
        const uri = String(params.uri || '');
        if (uri === 'flashmed://ai-booking/policy') {
          return jsonRpcOk(id, {
            contents: [
              {
                uri,
                mimeType: 'text/plain',
                text: 'FlashMed allows verified AI assistants to book real-time OPD appointments without user OTP/signup: max 1 active AI booking per patient phone per doctor/day, max 2 per 24h across doctors, and daily clinic slot protection. Free Pay-at-Clinic bookings confirm immediately; advance-fee bookings return a 15-minute reservation and 1-tap PayU link.',
              },
            ],
          });
        }
        if (uri === 'flashmed://doctors/summary') {
          const doctors = await fetchAllDoctorsSSR(1800);
          const tax = buildDoctorTaxonomy(doctors);
          return jsonRpcOk(id, {
            contents: [
              {
                uri,
                mimeType: 'application/json',
                text: JSON.stringify({
                  totalActiveDoctors: doctors.length,
                  topCities: tax.cities.slice(0, 20),
                  topSpecialties: tax.specialties.slice(0, 25),
                }),
              },
            ],
          });
        }
        return jsonRpcErr(id, -32602, `Resource not found: ${uri}`);
      }

      default:
        return jsonRpcErr(id, -32601, `Method not found: ${method}`);
    }
  };

  if (Array.isArray(payload)) {
    const out = (await Promise.all(payload.map((m) => handleOne(m as Record<string, unknown>)))).filter(Boolean);
    return Response.json(out, { status: 200, headers: MCP_HEADERS });
  }

  const single = await handleOne(payload as Record<string, unknown>);
  if (single === null) {
    return new Response(null, { status: 202, headers: MCP_HEADERS });
  }
  return Response.json(single, { status: 200, headers: MCP_HEADERS });
}
