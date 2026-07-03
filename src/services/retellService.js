/**
 * retellService.js
 * All Retell AI API interactions (client-side, no backend).
 * Base URL: https://api.retellai.com
 */

const RETELL_BASE_URL = "https://api.retellai.com";

// ---------------------------------------------------------------------------
// Internal helper
// ---------------------------------------------------------------------------

/**
 * POST to the Retell API and return parsed JSON.
 * Throws an Error with a human-readable message on HTTP failure.
 */
async function retellPost(endpoint, privateKey, body = {}) {
  const url = `${RETELL_BASE_URL}${endpoint}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${privateKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(
      `Retell API error ${response.status} (${response.statusText}): ${errorText}`
    );
  }

  return response.json();
}

// ---------------------------------------------------------------------------
// 3.1 fetchRetellCalls
// ---------------------------------------------------------------------------

/**
 * Fetch a list of calls from Retell AI.
 *
 * @param {string} apiKey
 * @param {string} agentId
 * @param {{ limit?: number, startTimestamp?: number, endTimestamp?: number }} filters
 *   startTimestamp / endTimestamp are Unix epoch milliseconds.
 * @returns {Promise<object[]>} Raw Retell call objects
 */
export async function fetchRetellCalls(privateKey, agentIds, filters = {}) {
  const { limit = 100, startTimestamp, endTimestamp } = filters;

  const filterCriteria = {};
  if (startTimestamp != null) filterCriteria.start_timestamp = startTimestamp;
  if (endTimestamp != null) filterCriteria.end_timestamp = endTimestamp;

  const agentArray = Array.isArray(agentIds) ? agentIds : [agentIds];

  const body = {
    agent_id: agentArray,
    limit,
    ...(Object.keys(filterCriteria).length ? { filter_criteria: filterCriteria } : {}),
  };

  const data = await retellPost("/v2/list-calls", privateKey, body);

  // Retell returns an array directly or an object with a `calls` key
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.calls)) return data.calls;

  console.warn("[retellService] Unexpected response shape from /v2/list-calls:", data);
  return [];
}

// ---------------------------------------------------------------------------
// 3.2 transformRetellCall
// ---------------------------------------------------------------------------

/**
 * Map a raw Retell call object to the unified NormalizedCall schema.
 *
 * @param {object} rawCall - Raw object returned by the Retell API
 * @returns {NormalizedCall}
 */
export function transformRetellCall(rawCall) {
  const startedAt =
    rawCall.start_timestamp != null
      ? new Date(rawCall.start_timestamp).toISOString()
      : null;

  const endedAt =
    rawCall.end_timestamp != null
      ? new Date(rawCall.end_timestamp).toISOString()
      : null;

  const durationSeconds =
    rawCall.duration_ms != null ? rawCall.duration_ms / 1000 : null;

  return {
    id: rawCall.call_id,
    provider: "retell",
    status: rawCall.call_status ?? null,
    startedAt,
    endedAt,
    durationSeconds,
    cost: null, // Retell does not expose cost in list API
    transcript: rawCall.transcript ?? null,
    recordingUrl: rawCall.recording_url ?? null,
    endedReason: rawCall.disconnection_reason ?? null,
    phoneNumber: rawCall.from_number ?? null,
    agentId: rawCall.agent_id ?? null,
    // Retell-specific fields
    sentiment: rawCall.call_analysis?.user_sentiment ?? null,
    callSummary: rawCall.call_analysis?.call_summary ?? null,
  };
}

// ---------------------------------------------------------------------------
// 3.3 testRetellConnection
// ---------------------------------------------------------------------------

/**
 * Verify that the supplied Retell credentials are valid by making a single call.
 *
 * @param {string} apiKey
 * @param {string} agentId
 * @returns {Promise<{ success: boolean, error: string | null }>}
 */
// ---------------------------------------------------------------------------
// 3.4 fetchRetellChats
// ---------------------------------------------------------------------------

/**
 * Fetch chat conversations from Retell AI.
 * Endpoint: POST /v3/list-chats
 *
 * @param {string} apiKey
 * @param {string[]} agentIds
 * @param {{ limit?: number, startTimestamp?: number, endTimestamp?: number }} filters
 * @returns {Promise<object[]>} Raw Retell chat objects
 */
export async function fetchRetellChats(privateKey, agentIds, filters = {}) {
  const { limit = 50, startTimestamp, endTimestamp } = filters;

  const filterCriteria = {};
  if (startTimestamp != null) filterCriteria.start_timestamp = startTimestamp;
  if (endTimestamp != null) filterCriteria.end_timestamp = endTimestamp;

  const agentArray = Array.isArray(agentIds) ? agentIds : [agentIds];

  const body = {
    filter_criteria: {
      ...(agentArray.length ? { agent_id: agentArray } : {}),
      ...filterCriteria,
    },
    sort_order: "descending",
    limit,
  };

  const data = await retellPost("/v3/list-chats", privateKey, body);

  // Retell v3 returns { items: [...], pagination_key, has_more }
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data)) return data;

  console.warn("[retellService] Unexpected response shape from /v3/list-chats:", data);
  return [];
}

// ---------------------------------------------------------------------------
// 3.5 transformRetellChat
// ---------------------------------------------------------------------------

/**
 * Map a raw Retell chat object to a unified NormalizedChat shape.
 *
 * @param {object} raw - Raw object from Retell /v3/list-chats
 * @returns {object}
 */
export function transformRetellChat(raw) {
  return {
    id: raw.chat_id,
    provider: "retell",
    assistantId: raw.agent_id ?? null,
    messages: Array.isArray(raw.transcript) ? raw.transcript : [],
    startedAt: raw.start_timestamp != null
      ? new Date(raw.start_timestamp).toISOString()
      : null,
    endedAt: raw.end_timestamp != null
      ? new Date(raw.end_timestamp).toISOString()
      : null,
    status: raw.status ?? "unknown",
    messageCount: Array.isArray(raw.transcript) ? raw.transcript.length : 0,
  };
}

// ---------------------------------------------------------------------------
// 3.3 testRetellConnection (unchanged below)
// ---------------------------------------------------------------------------

export async function testRetellConnection(privateKey, agentId) {
  try {
    if (!privateKey?.trim()) throw new Error("API key is required");
    if (!agentId?.trim()) throw new Error("Agent ID is required");

    await retellPost("/v2/list-calls", privateKey, {
      agent_id: [agentId],
      limit: 1,
    });

    return { success: true, error: null };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

// ---------------------------------------------------------------------------
// 6.1 getRetellCallById (used by call-detail helper)
// ---------------------------------------------------------------------------

/**
 * Fetch a single Retell call by its ID.
 *
 * @param {string} apiKey
 * @param {string} callId
 * @returns {Promise<object>} Full Retell call object
 */
export async function getRetellCallById(privateKey, callId) {
  const data = await retellPost("/v2/get-call", privateKey, { call_id: callId });
  return data;
}
