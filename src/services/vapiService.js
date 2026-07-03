/**
 * vapiService.js
 * All VAPI API interactions (client-side, no backend).
 * Base URL: https://api.vapi.ai
 */

const VAPI_BASE_URL = "https://api.vapi.ai";

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Build a query string from a plain object, omitting undefined/null values.
 */
function buildQuery(params) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      qs.append(key, value);
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

/**
 * Execute a fetch against the VAPI API and return parsed JSON.
 * Throws an Error with a human-readable message on HTTP failure.
 */
async function vapiGet(endpoint, privateKey, queryParams = {}) {
  const url = `${VAPI_BASE_URL}${endpoint}${buildQuery(queryParams)}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${privateKey}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    console.warn(`[vapiService] ${endpoint} failed:`, response.status, errorText);
    throw new Error(
      `VAPI API error ${response.status} (${response.statusText}): ${errorText}`
    );
  }

  const json = await response.json();
  console.log(`[vapiService] ${endpoint} returned:`, Array.isArray(json) ? `${json.length} items` : typeof json, json);
  return json;
}

// ---------------------------------------------------------------------------
// 2.1 fetchVapiCalls
// ---------------------------------------------------------------------------

/**
 * Fetch a list of calls from VAPI.
 *
 * @param {string} apiKey
 * @param {string} assistantId
 * @param {{ limit?: number, createdAtGt?: string, createdAtLt?: string }} filters
 * @returns {Promise<object[]>} Raw VAPI call objects
 */
export async function fetchVapiCalls(privateKey, assistantId, filters = {}) {
  const { limit = 100, createdAtGt, createdAtLt } = filters;

  const params = {
    assistantId,
    limit,
    ...(createdAtGt ? { createdAtGt } : {}),
    ...(createdAtLt ? { createdAtLt } : {}),
  };

  const data = await vapiGet("/call", privateKey, params);

  // VAPI may return an array directly or an object with a `calls` / `data` key
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.calls)) return data.calls;
  if (Array.isArray(data?.data)) return data.data;

  console.warn("[vapiService] Unexpected response shape from /call:", data);
  return [];
}

// ---------------------------------------------------------------------------
// 2.2 transformVapiCall
// ---------------------------------------------------------------------------

/**
 * Map a raw VAPI call object to the unified NormalizedCall schema.
 *
 * @param {object} rawCall - Raw object returned by the VAPI API
 * @returns {NormalizedCall}
 */
export function transformVapiCall(rawCall) {
  const startedAt = rawCall.startedAt ?? rawCall.createdAt ?? null;
  const endedAt = rawCall.endedAt ?? null;

  let durationSeconds = null;
  if (startedAt && endedAt) {
    const diffMs = new Date(endedAt) - new Date(startedAt);
    durationSeconds = diffMs > 0 ? diffMs / 1000 : 0;
  }

  return {
    id: rawCall.id,
    provider: "vapi",
    status: rawCall.status ?? null,
    startedAt,
    endedAt,
    durationSeconds,
    cost: rawCall.cost ?? null,
    transcript: rawCall.transcript ?? null,
    recordingUrl: rawCall.recordingUrl ?? null,
    endedReason: rawCall.endedReason ?? null,
    phoneNumber: rawCall.customer?.number ?? null,
    assistantId: rawCall.assistantId ?? null,
  };
}

// ---------------------------------------------------------------------------
// 2.3 testVapiConnection
// ---------------------------------------------------------------------------

/**
 * Verify that the supplied VAPI credentials are valid by making a single call.
 *
 * @param {string} apiKey
 * @param {string} assistantId
 * @returns {Promise<{ success: boolean, error: string | null }>}
 */
// ---------------------------------------------------------------------------
// 2.4 fetchVapiChats
// ---------------------------------------------------------------------------

/**
 * Fetch a list of chat conversations from VAPI.
 *
 * @param {string} privateKey
 * @param {string} assistantId
 * @param {{ limit?: number, createdAtGt?: string, createdAtLt?: string }} filters
 * @returns {Promise<object[]>} Raw VAPI chat objects
 */
export async function fetchVapiChats(privateKey, assistantId, filters = {}) {
  const { limit = 50, createdAtGt, createdAtLt } = filters;

  const params = {
    assistantId,
    limit,
    sortOrder: "DESC",
    ...(createdAtGt ? { createdAtGt } : {}),
    ...(createdAtLt ? { createdAtLt } : {}),
  };

  const data = await vapiGet("/chat", privateKey, params);

  // VAPI chat response shape: { chats: [...] } or array
  if (Array.isArray(data?.chats)) return data.chats;
  if (Array.isArray(data)) return data;

  console.warn("[vapiService] Unexpected response shape from /chat:", data);
  return [];
}

// ---------------------------------------------------------------------------
// 2.5 transformVapiChat
// ---------------------------------------------------------------------------

/**
 * Map a raw VAPI chat object to a unified NormalizedChat shape.
 *
 * @param {object} raw - Raw object returned by VAPI /chat endpoint
 * @returns {object}
 */
export function transformVapiChat(raw) {
  return {
    id: raw.id,
    provider: "vapi",
    assistantId: raw.assistantId ?? null,
    messages: Array.isArray(raw.messages) ? raw.messages : [],
    startedAt: raw.createdAt ?? null,
    endedAt: raw.updatedAt ?? null,
    status: raw.status ?? "unknown",
    messageCount: Array.isArray(raw.messages) ? raw.messages.length : 0,
  };
}

// ---------------------------------------------------------------------------
// 2.3 testVapiConnection (unchanged below)
// ---------------------------------------------------------------------------

export async function testVapiConnection(privateKey, assistantId) {
  try {
    if (!privateKey?.trim()) throw new Error("Private API key is required");
    if (!assistantId?.trim()) throw new Error("Assistant ID is required");

    await vapiGet("/call", privateKey, { assistantId, limit: 1 });

    return { success: true, error: null };
  } catch (err) {
    return { success: false, error: err.message };
  }
}
