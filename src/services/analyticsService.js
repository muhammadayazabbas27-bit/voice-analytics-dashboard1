/**
 * analyticsService.js
 * Pure computation functions — no side-effects, no API calls.
 * Takes an array of NormalizedCall objects and returns an AnalyticsSummary.
 */

// ---------------------------------------------------------------------------
// Internal date helper
// ---------------------------------------------------------------------------

/**
 * Format a Date (or ISO string) to "YYYY-MM-DD".
 */
function toDateStr(dateInput) {
  if (!dateInput) return null;
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// 4.2 computeAnalytics
// ---------------------------------------------------------------------------

/**
 * Derive all analytics metrics from a NormalizedCall array.
 *
 * @param {NormalizedCall[]} calls
 * @returns {AnalyticsSummary}
 */
export function computeAnalytics(calls = []) {
  // ── Provider counts ──────────────────────────────────────────────────────
  const totalByProvider = { vapi: 0, retell: 0 };

  // ── Duration accumulators ────────────────────────────────────────────────
  let totalDurationSeconds = 0;
  let durationCount = 0; // calls that actually have a duration

  // ── Cost ─────────────────────────────────────────────────────────────────
  let totalCost = 0;

  // ── Status ───────────────────────────────────────────────────────────────
  let endedCount = 0;
  const statusMap = {}; // { [status]: number }

  // ── Time-series buckets ───────────────────────────────────────────────────
  // { [dateStr]: { count, vapi, retell, totalDuration, durationCount } }
  const dailyMap = {};

  // ── Sentiment (Retell only) ───────────────────────────────────────────────
  const sentimentBreakdown = { Positive: 0, Neutral: 0, Negative: 0 };

  // ── Single pass ───────────────────────────────────────────────────────────
  for (const call of calls) {
    // Provider counts
    if (call.provider === "vapi") totalByProvider.vapi += 1;
    else if (call.provider === "retell") totalByProvider.retell += 1;

    // Duration
    if (typeof call.durationSeconds === "number" && call.durationSeconds >= 0) {
      totalDurationSeconds += call.durationSeconds;
      durationCount += 1;
    }

    // Cost (VAPI only)
    if (typeof call.cost === "number") {
      totalCost += call.cost;
    }

    // Status
    const status = call.status ?? "unknown";
    statusMap[status] = (statusMap[status] ?? 0) + 1;
    if (status === "ended") endedCount += 1;

    // Sentiment
    const sent = call.sentiment;
    if (sent === "Positive") sentimentBreakdown.Positive += 1;
    else if (sent === "Neutral") sentimentBreakdown.Neutral += 1;
    else if (sent === "Negative") sentimentBreakdown.Negative += 1;

    // Daily bucket
    const dateStr = toDateStr(call.startedAt);
    if (dateStr) {
      if (!dailyMap[dateStr]) {
        dailyMap[dateStr] = {
          date: dateStr,
          count: 0,
          vapi: 0,
          retell: 0,
          totalDuration: 0,
          durationCount: 0,
        };
      }
      const bucket = dailyMap[dateStr];
      bucket.count += 1;
      if (call.provider === "vapi") bucket.vapi += 1;
      else if (call.provider === "retell") bucket.retell += 1;

      if (typeof call.durationSeconds === "number" && call.durationSeconds >= 0) {
        bucket.totalDuration += call.durationSeconds;
        bucket.durationCount += 1;
      }
    }
  }

  // ── Derived aggregates ────────────────────────────────────────────────────
  const totalCalls = calls.length;
  const avgDurationSeconds =
    durationCount > 0 ? totalDurationSeconds / durationCount : 0;
  const successRate =
    totalCalls > 0 ? (endedCount / totalCalls) * 100 : 0;

  // ── Sort daily data by date ascending ─────────────────────────────────────
  const sortedDates = Object.keys(dailyMap).sort();

  const callsByDate = sortedDates.map((date) => {
    const { count, vapi, retell } = dailyMap[date];
    return { date, count, vapi, retell };
  });

  const avgDurationByDay = sortedDates.map((date) => {
    const { totalDuration, durationCount: dc } = dailyMap[date];
    return {
      date,
      avgDuration: dc > 0 ? totalDuration / dc : 0,
    };
  });

  // ── Status breakdown for pie chart ────────────────────────────────────────
  const callsByStatus = Object.entries(statusMap).map(([status, count]) => ({
    status,
    count,
  }));

  return {
    totalCalls,
    totalByProvider,
    avgDurationSeconds,
    totalDurationSeconds,
    totalCost,
    successRate,
    callsByDate,
    callsByStatus,
    avgDurationByDay,
    sentimentBreakdown,
  };
}
