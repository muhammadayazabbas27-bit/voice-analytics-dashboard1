import React, { createContext, useContext, useState, useCallback, useEffect } from "react";

const STORAGE_KEY = "voice_analytics_credentials";

const DEFAULT_CREDENTIALS = {
  vapi: {
    publicKey: "",
    privateKey: "",
    assistants: [],
    enabled: false,
  },
  retell: {
    publicKey: "",
    privateKey: "",
    agents: [],
    enabled: false,
  },
  calendly: {
    embedUrl: "",
  },
  crm: {
    embedUrl: "",
  },
};

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CREDENTIALS;
    const parsed = JSON.parse(raw);

    const merged = {
      vapi: { ...DEFAULT_CREDENTIALS.vapi, ...parsed.vapi },
      retell: { ...DEFAULT_CREDENTIALS.retell, ...parsed.retell },
      calendly: { ...DEFAULT_CREDENTIALS.calendly, ...parsed.calendly },
      crm: { ...DEFAULT_CREDENTIALS.crm, ...parsed.crm },
    };

    // Migration: old single assistantId/agentId → array format
    if (parsed.vapi?.assistantId) {
      if (!Array.isArray(merged.vapi.assistants) || merged.vapi.assistants.length === 0) {
        merged.vapi.assistants = [{ id: parsed.vapi.assistantId, name: "Default" }];
      }
      delete merged.vapi.assistantId;
    }
    if (!Array.isArray(merged.vapi.assistants)) {
      merged.vapi.assistants = [];
    }

    if (parsed.retell?.agentId) {
      if (!Array.isArray(merged.retell.agents) || merged.retell.agents.length === 0) {
        merged.retell.agents = [{ id: parsed.retell.agentId, name: "Default" }];
      }
      delete merged.retell.agentId;
    }
    if (!Array.isArray(merged.retell.agents)) {
      merged.retell.agents = [];
    }

    // Migration: old single apiKey → publicKey + privateKey
    if (parsed.retell?.apiKey && !merged.retell.privateKey) {
      merged.retell.privateKey = parsed.retell.apiKey;
      merged.retell.publicKey = parsed.retell.publicKey || "";
      delete merged.retell.apiKey;
    }

    return merged;
  } catch {
    return DEFAULT_CREDENTIALS;
  }
}

function saveToStorage(credentials) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials));
  } catch (err) {
    console.error("[CredentialsContext] Failed to persist credentials:", err);
  }
}

const CredentialsContext = createContext(null);

export function CredentialsProvider({ children }) {
  const [credentials, setCredentials] = useState(() => loadFromStorage());

  useEffect(() => {
    saveToStorage(credentials);
  }, [credentials]);

  const saveCredentials = useCallback((provider, data) => {
    setCredentials((prev) => ({
      ...prev,
      [provider]: {
        ...prev[provider],
        ...data,
      },
    }));
  }, []);

  const clearCredentials = useCallback((provider) => {
    setCredentials((prev) => ({
      ...prev,
      [provider]: { ...DEFAULT_CREDENTIALS[provider] },
    }));
  }, []);

  const hasValidCredentials = useCallback(
    (provider) => {
      const cred = credentials[provider];
      if (!cred) return false;

      switch (provider) {
        case "vapi":
          return (
            Boolean(cred.publicKey?.trim()) &&
            Boolean(cred.privateKey?.trim()) &&
            Array.isArray(cred.assistants) &&
            cred.assistants.length > 0 &&
            cred.assistants.some((a) => Boolean(a.id?.trim())) &&
            cred.enabled === true
          );
        case "retell":
          return (
            Boolean(cred.privateKey?.trim()) &&
            Array.isArray(cred.agents) &&
            cred.agents.length > 0 &&
            cred.agents.some((a) => Boolean(a.id?.trim())) &&
            cred.enabled === true
          );
        case "calendly":
          return Boolean(cred.embedUrl?.trim());
        case "crm":
          return Boolean(cred.embedUrl?.trim());
        default:
          return false;
      }
    },
    [credentials]
  );

  const value = {
    credentials,
    saveCredentials,
    clearCredentials,
    hasValidCredentials,
  };

  return (
    <CredentialsContext.Provider value={value}>
      {children}
    </CredentialsContext.Provider>
  );
}

export function useCredentials() {
  const ctx = useContext(CredentialsContext);
  if (!ctx) {
    throw new Error("useCredentials must be used within a CredentialsProvider");
  }
  return ctx;
}

export default CredentialsContext;
