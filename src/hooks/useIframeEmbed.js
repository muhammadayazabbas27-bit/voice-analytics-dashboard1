/**
 * useIframeEmbed.js
 * Thin hook that reads / writes embed URLs for calendar and CRM iframes.
 * The URL is persisted via CredentialsContext → localStorage.
 */

import { useCallback } from "react";
import { useCredentials } from "../context/CredentialsContext";

/**
 * @param {"calendar" | "crm"} type
 * @returns {{
 *   url: string | null,
 *   isConfigured: boolean,
 *   setUrl: (url: string) => void
 * }}
 */
export function useIframeEmbed(type) {
  const { credentials, saveCredentials } = useCredentials();

  // Map hook type → credentials provider key
  const providerKey = type === "calendar" ? "calendly" : "crm";
  const embedUrl = credentials[providerKey]?.embedUrl?.trim() || null;

  const setUrl = useCallback(
    (url) => {
      saveCredentials(providerKey, { embedUrl: url });
    },
    [providerKey, saveCredentials]
  );

  return {
    url: embedUrl || null,
    isConfigured: Boolean(embedUrl),
    setUrl,
  };
}
