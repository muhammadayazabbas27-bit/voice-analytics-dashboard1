/**
 * useFilters.js
 * Manages filter state and provides helper functions plus preset date ranges.
 * No dependencies on external libraries — uses only native Date APIs.
 */

import { useState, useCallback, useMemo } from "react";

// ---------------------------------------------------------------------------
// 5.2 Date preset helpers
// ---------------------------------------------------------------------------

/**
 * Return midnight (00:00:00.000) of a given date.
 */
function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Return 23:59:59.999 of a given date.
 */
function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

/**
 * Subtract `days` calendar days from `date`.
 */
function subDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() - days);
  return d;
}

/**
 * Preset date-range factories.
 * Each function returns { from: Date, to: Date }.
 */
export const DATE_PRESETS = {
  today: () => ({
    from: startOfDay(new Date()),
    to: new Date(),
  }),

  last7days: () => ({
    from: startOfDay(subDays(new Date(), 7)),
    to: new Date(),
  }),

  last30days: () => ({
    from: startOfDay(subDays(new Date(), 30)),
    to: new Date(),
  }),

  thisMonth: () => {
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return { from, to: now };
  },

  /** Placeholder — caller provides custom from/to via setDateRange */
  custom: null,
};

// ---------------------------------------------------------------------------
// Default filter state
// ---------------------------------------------------------------------------

const DEFAULT_FILTERS = {
  dateRange: { from: null, to: null },
  provider: "all",   // "all" | "vapi" | "retell"
  status: "all",     // "all" | "ended" | "failed"
  searchQuery: "",
};

// ---------------------------------------------------------------------------
// 5.1 useFilters hook
// ---------------------------------------------------------------------------

/**
 * @returns {{
 *   filters: object,
 *   setDateRange: (from: Date|null, to: Date|null) => void,
 *   setProvider: (value: string) => void,
 *   setStatus: (value: string) => void,
 *   setSearch: (query: string) => void,
 *   resetFilters: () => void,
 *   applyPreset: (presetKey: string) => void,
 *   applyFiltersToCallList: (calls: NormalizedCall[], filters: object) => NormalizedCall[]
 * }}
 */
export function useFilters() {
  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS });

  // ── Setters ───────────────────────────────────────────────────────────────

  const setDateRange = useCallback((from, to) => {
    setFilters((prev) => ({
      ...prev,
      dateRange: { from: from ?? null, to: to ?? null },
    }));
  }, []);

  const setProvider = useCallback((value) => {
    setFilters((prev) => ({ ...prev, provider: value }));
  }, []);

  const setStatus = useCallback((value) => {
    setFilters((prev) => ({ ...prev, status: value }));
  }, []);

  const setSearch = useCallback((query) => {
    setFilters((prev) => ({ ...prev, searchQuery: query }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({ ...DEFAULT_FILTERS });
  }, []);

  /**
   * Apply a named date preset.
   * @param {"today"|"last7days"|"last30days"|"thisMonth"} presetKey
   */
  const applyPreset = useCallback((presetKey) => {
    const factory = DATE_PRESETS[presetKey];
    if (typeof factory !== "function") return;
    const { from, to } = factory();
    setFilters((prev) => ({
      ...prev,
      dateRange: { from, to },
    }));
  }, []);

  // ── Client-side filter application ───────────────────────────────────────

  /**
   * Filter an already-fetched NormalizedCall array using the current (or
   * supplied) filter state.  Useful for instant UI filtering without
   * re-fetching from the API.
   *
   * @param {NormalizedCall[]} calls
   * @param {object} [overrideFilters] - Optional filter object; defaults to hook state
   * @returns {NormalizedCall[]}
   */
  const applyFiltersToCallList = useCallback(
    (calls, overrideFilters) => {
      const f = overrideFilters ?? filters;
      let result = calls;

      // ── Provider filter ───────────────────────────────────────────────────
      if (f.provider && f.provider !== "all") {
        result = result.filter((c) => c.provider === f.provider);
      }

      // ── Status filter ─────────────────────────────────────────────────────
      if (f.status && f.status !== "all") {
        result = result.filter((c) => c.status === f.status);
      }

      // ── Date range filter (client-side, for merged local data) ────────────
      if (f.dateRange?.from) {
        const fromMs = new Date(f.dateRange.from).getTime();
        result = result.filter((c) => {
          if (!c.startedAt) return false;
          return new Date(c.startedAt).getTime() >= fromMs;
        });
      }
      if (f.dateRange?.to) {
        const toMs = new Date(f.dateRange.to).getTime();
        result = result.filter((c) => {
          if (!c.startedAt) return false;
          return new Date(c.startedAt).getTime() <= toMs;
        });
      }

      // ── Search filter (transcript + phone number) ─────────────────────────
      if (f.searchQuery?.trim()) {
        const query = f.searchQuery.trim().toLowerCase();
        result = result.filter((c) => {
          const transcriptHit = searchTranscript(c.transcript, query);
          const phoneHit = c.phoneNumber?.toLowerCase().includes(query);
          const idHit = c.id?.toLowerCase().includes(query);
          return transcriptHit || phoneHit || idHit;
        });
      }

      return result;
    },
    [filters]
  );

  return {
    filters,
    setDateRange,
    setProvider,
    setStatus,
    setSearch,
    resetFilters,
    applyPreset,
    applyFiltersToCallList,
  };
}

// ---------------------------------------------------------------------------
// Internal search helper
// ---------------------------------------------------------------------------

/**
 * Search inside a transcript value.
 * VAPI transcript → plain string.
 * Retell transcript → array of { role, content, words? }.
 * Returns true if the query matches.
 */
function searchTranscript(transcript, query) {
  if (!transcript) return false;

  // String transcript (VAPI)
  if (typeof transcript === "string") {
    return transcript.toLowerCase().includes(query);
  }

  // Array transcript (Retell)
  if (Array.isArray(transcript)) {
    return transcript.some((turn) =>
      typeof turn.content === "string" && turn.content.toLowerCase().includes(query)
    );
  }

  return false;
}
