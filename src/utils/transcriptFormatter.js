/**
 * transcriptFormatter.js
 * Normalises both VAPI (string) and Retell (array) transcripts into a
 * unified array of turn objects.
 *
 * Also includes getCallById — the thin API call used by the detail view.
 */

// ---------------------------------------------------------------------------
// 6.2 formatTranscript
// ---------------------------------------------------------------------------

/**
 * Unified transcript turn shape:
 * { role: "agent" | "user", content: string, timestamp?: number }
 *
 * @typedef {{ role: "agent"|"user", content: string, timestamp?: number }} TranscriptTurn
 */

/**
 * Normalise a raw transcript value (VAPI string or Retell array) into a
 * consistent array of TranscriptTurn objects.
 *
 * VAPI transcript format:
 *   A single string where each line is prefixed with a speaker label, e.g.:
 *   "AI: Hello there.\nUser: Hi, how are you?\nAI: I'm great!"
 *   If no labels are found the entire string is treated as one agent turn.
 *
 * Retell transcript format:
 *   Array of { role: string, content: string, words?: Array<{ word, start, end }> }
 *   `role` is typically "agent" or "user".
 *
 * @param {string | Array | null | undefined} transcript
 * @returns {TranscriptTurn[]}
 */
export function formatTranscript(transcript) {
  if (!transcript) return [];

  // ── Retell format: already an array of turn objects ────────────────────
  if (Array.isArray(transcript)) {
    return transcript
      .filter((turn) => turn && typeof turn.content === "string")
      .map((turn) => {
        // Derive the first word timestamp from the `words` array if present
        const timestamp =
          Array.isArray(turn.words) && turn.words.length > 0
            ? turn.words[0].start ?? undefined
            : undefined;

        return {
          role: normaliseRole(turn.role),
          content: turn.content.trim(),
          ...(timestamp !== undefined ? { timestamp } : {}),
        };
      });
  }

  // ── VAPI format: plain string ───────────────────────────────────────────
  if (typeof transcript === "string") {
    return parseVapiTranscriptString(transcript);
  }

  console.warn("[transcriptFormatter] Unrecognised transcript format:", typeof transcript);
  return [];
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Map provider-specific role strings to our canonical "agent" | "user".
 *
 * @param {string} rawRole
 * @returns {"agent"|"user"}
 */
function normaliseRole(rawRole) {
  if (typeof rawRole !== "string") return "agent";
  const r = rawRole.toLowerCase().trim();

  if (r === "user" || r === "human" || r === "customer") return "user";
  // "agent", "assistant", "ai", "bot", "system" → agent
  return "agent";
}

/**
 * Parse a VAPI-style transcript string into turns.
 *
 * Supports these speaker prefix formats (case-insensitive):
 *   "AI:", "Agent:", "Assistant:", "Bot:", "User:", "Human:", "Customer:"
 *
 * Lines without a recognised prefix are appended to the previous turn's
 * content (continuation). If no prefixes are found at all, the whole string
 * is returned as a single agent turn.
 *
 * @param {string} raw
 * @returns {TranscriptTurn[]}
 */
function parseVapiTranscriptString(raw) {
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);

  // Pattern: "Label: rest of text"
  const prefixPattern = /^(AI|Agent|Assistant|Bot|User|Human|Customer)\s*:\s*/i;

  const turns = [];
  let hasAnyPrefix = false;

  for (const line of lines) {
    const match = line.match(prefixPattern);
    if (match) {
      hasAnyPrefix = true;
      const rawRole = match[1];
      const content = line.slice(match[0].length).trim();
      turns.push({ role: normaliseRole(rawRole), content });
    } else if (turns.length > 0 && hasAnyPrefix) {
      // Continuation of previous turn
      turns[turns.length - 1].content += " " + line.trim();
    } else {
      // No prefix found — treat as agent line (will be revisited below)
      turns.push({ role: "agent", content: line.trim() });
    }
  }

  // If we never saw any prefixes, wrap the whole thing as one agent turn
  if (!hasAnyPrefix) {
    return [{ role: "agent", content: raw.trim() }];
  }

  return turns;
}

// ---------------------------------------------------------------------------
// 6.1 getCallById — thin API wrappers used by the call-detail view
// ---------------------------------------------------------------------------

import { testVapiConnection } from "../services/vapiService";
import { getRetellCallById } from "../services/retellService";

/**
 * Fetch a single call's full detail (including complete transcript).
 *
 * @param {string} callId
 * @param {"vapi"|"retell"} provider
 * @param {string} privateKey
 * @returns {Promise<object>} Full raw call object from the respective provider
 */
export async function getCallById(callId, provider, privateKey) {
  if (!callId) throw new Error("callId is required");
  if (!privateKey) throw new Error("privateKey is required");

  if (provider === "vapi") {
    const url = `https://api.vapi.ai/call/${encodeURIComponent(callId)}`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${privateKey}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      throw new Error(
        `VAPI API error ${response.status} (${response.statusText}): ${errorText}`
      );
    }

    return response.json();
  }

  if (provider === "retell") {
    return getRetellCallById(privateKey, callId);
  }

  throw new Error(`Unknown provider: ${provider}`);
}
