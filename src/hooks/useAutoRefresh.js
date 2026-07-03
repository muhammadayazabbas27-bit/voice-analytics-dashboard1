/**
 * useAutoRefresh.js
 * Periodically calls a fetch function, pausing when the tab is hidden.
 */

import { useState, useEffect, useRef, useCallback } from "react";

const DEFAULT_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Automatically calls `fetchFn` every `intervalMs`.
 * Pauses when the browser tab is not visible; resumes when it becomes visible.
 *
 * @param {() => void | Promise<void>} fetchFn  - Function to call on each tick
 * @param {number} [intervalMs=300000]           - Polling interval in ms
 *
 * @returns {{
 *   lastRefreshed: Date | null,
 *   triggerManualRefresh: () => void
 * }}
 */
export function useAutoRefresh(fetchFn, intervalMs = DEFAULT_INTERVAL_MS) {
  const [lastRefreshed, setLastRefreshed] = useState(null);

  // Keep a stable reference to fetchFn so the interval doesn't reset
  // every time the consumer re-renders.
  const fetchRef = useRef(fetchFn);
  useEffect(() => {
    fetchRef.current = fetchFn;
  }, [fetchFn]);

  // Track whether the tab is currently visible
  const isVisibleRef = useRef(
    typeof document !== "undefined"
      ? document.visibilityState === "visible"
      : true
  );

  // The timer ID so we can clear it on cleanup
  const timerRef = useRef(null);

  // ── Core tick ─────────────────────────────────────────────────────────────
  const tick = useCallback(async () => {
    if (!isVisibleRef.current) return; // skip while hidden
    try {
      await fetchRef.current();
    } catch (err) {
      // Let the consumer decide how to handle errors via its own state
      console.warn("[useAutoRefresh] fetchFn threw:", err);
    }
    setLastRefreshed(new Date());
  }, []);

  // ── Schedule the recurring timer ──────────────────────────────────────────
  useEffect(() => {
    timerRef.current = setInterval(tick, intervalMs);
    return () => clearInterval(timerRef.current);
  }, [tick, intervalMs]);

  // ── Pause / resume on visibility changes ──────────────────────────────────
  useEffect(() => {
    function handleVisibility() {
      const visible = document.visibilityState === "visible";
      isVisibleRef.current = visible;

      if (visible) {
        // Immediately refresh when tab becomes visible again
        tick();
      }
    }

    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, [tick]);

  // ── Manual trigger ─────────────────────────────────────────────────────────
  const triggerManualRefresh = useCallback(async () => {
    try {
      await fetchRef.current();
    } catch (err) {
      console.warn("[useAutoRefresh] Manual refresh threw:", err);
    }
    setLastRefreshed(new Date());
  }, []);

  return { lastRefreshed, triggerManualRefresh };
}
