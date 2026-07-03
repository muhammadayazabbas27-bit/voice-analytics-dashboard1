/**
 * exportUtils.js
 * Client-side CSV and JSON export — no backend required.
 * Triggers a file download via a temporary <a> element.
 */

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Create a temporary URL from a Blob, trigger a download, then revoke the URL.
 *
 * @param {Blob}   blob     - The file content
 * @param {string} filename - Suggested filename for the download dialog
 */
function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";

  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  // Revoke after a short delay to ensure the download starts
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Escape a cell value for CSV:
 *   - Convert to string
 *   - Wrap in double quotes if the value contains a comma, quote, or newline
 *   - Escape existing double quotes by doubling them
 *
 * @param {*} value
 * @returns {string}
 */
function escapeCSVCell(value) {
  if (value === null || value === undefined) return "";
  const str = String(value);
  // Wrap in quotes if needed
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// ---------------------------------------------------------------------------
// Export field definitions
// ---------------------------------------------------------------------------

/** The columns to include in the CSV export, in order. */
const CSV_FIELDS = [
  "id",
  "provider",
  "status",
  "startedAt",
  "endedAt",
  "durationSeconds",
  "cost",
  "phoneNumber",
  "endedReason",
  "sentiment",
];

// ---------------------------------------------------------------------------
// 8.1 exportToCSV
// ---------------------------------------------------------------------------

/**
 * Convert a NormalizedCall array to CSV and trigger a browser download.
 *
 * @param {NormalizedCall[]} calls
 * @param {string} [filename="calls_export.csv"]
 */
export function exportToCSV(calls, filename = "calls_export.csv") {
  if (!Array.isArray(calls) || calls.length === 0) {
    console.warn("[exportUtils] exportToCSV called with empty call list.");
    return;
  }

  // Header row
  const header = CSV_FIELDS.join(",");

  // Data rows
  const rows = calls.map((call) =>
    CSV_FIELDS.map((field) => escapeCSVCell(call[field])).join(",")
  );

  const csvContent = [header, ...rows].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, filename);
}

// ---------------------------------------------------------------------------
// 8.2 exportToJSON
// ---------------------------------------------------------------------------

/**
 * Serialise the full NormalizedCall array to JSON and trigger a browser download.
 *
 * @param {NormalizedCall[]} calls
 * @param {string} [filename="calls_export.json"]
 */
export function exportToJSON(calls, filename = "calls_export.json") {
  if (!Array.isArray(calls)) {
    console.warn("[exportUtils] exportToJSON called with non-array value.");
    return;
  }

  const jsonContent = JSON.stringify(calls, null, 2);
  const blob = new Blob([jsonContent], {
    type: "application/json;charset=utf-8;",
  });
  triggerDownload(blob, filename);
}
