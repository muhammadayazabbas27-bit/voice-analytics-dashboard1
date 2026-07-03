import { useState, useEffect, useRef } from "react";
import { useCredentials } from "../context/CredentialsContext";
import { useClients } from "../context/ClientsContext";
import { fetchVapiCalls, transformVapiCall } from "../services/vapiService";
import { fetchRetellCalls, transformRetellCall } from "../services/retellService";
import { computeAnalytics } from "../services/analyticsService";

function toISO(date) {
  if (!date) return undefined;
  return date instanceof Date ? date.toISOString() : String(date);
}

function toUnixMs(date) {
  if (!date) return undefined;
  return date instanceof Date ? date.getTime() : new Date(date).getTime();
}

export function useDashboardData(filters = {}) {
  const { credentials, hasValidCredentials } = useCredentials();
  const { activeClient } = useClients();

  const [allCalls, setAllCalls] = useState([]);
  const [analytics, setAnalytics] = useState(() => computeAnalytics([]));
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({ vapi: null, retell: null });
  const [refreshKey, setRefreshKey] = useState(0);

  const mountedRef = useRef(true);

  const vapiKey = activeClient ? activeClient.vapi?.privateKey || '' : (credentials.vapi?.privateKey || '')
  const vapiAsstsKey = activeClient
    ? JSON.stringify(activeClient.vapi?.assistants?.length ? activeClient.vapi.assistants : (activeClient.vapi?.assistantId || ''))
    : JSON.stringify((credentials.vapi?.assistants || []).map(a => ({ id: a.id, name: a.name })))
  const vapiEnabled = activeClient ? !!(activeClient.vapi?.privateKey && (activeClient.vapi?.assistants?.length || activeClient.vapi?.assistantId)) : (credentials.vapi?.enabled || false)
  const retellKey = activeClient ? activeClient.retell?.apiKey || '' : (credentials.retell?.privateKey || '')
  const retellAgentsKey = activeClient
    ? JSON.stringify(activeClient.retell?.assistants?.length ? activeClient.retell.assistants : (activeClient.retell?.assistantId || ''))
    : JSON.stringify((credentials.retell?.agents || []).map(a => ({ id: a.id, name: a.name })))
  const retellEnabled = activeClient ? !!(activeClient.retell?.apiKey && (activeClient.retell?.assistants?.length || activeClient.retell?.assistantId)) : (credentials.retell?.enabled || false)
  const dateFromKey = filters.dateRange?.from ? new Date(filters.dateRange.from).getTime() : ''
  const dateToKey = filters.dateRange?.to ? new Date(filters.dateRange.to).getTime() : ''
  const providerKey = filters.provider || 'all'

  useEffect(() => {
    mountedRef.current = true
    setLoading(true);
    setErrors({ vapi: null, retell: null });

    const dateFrom = filters.dateRange?.from ?? null;
    const dateTo = filters.dateRange?.to ?? null;

    let vapiAssts, retellAgents
    if (activeClient) {
      vapiAssts = vapiKey && (activeClient.vapi?.assistants?.length || activeClient.vapi?.assistantId)
        ? (activeClient.vapi?.assistants?.length ? activeClient.vapi.assistants : [{ id: activeClient.vapi.assistantId, name: activeClient.name }])
        : []
      retellAgents = retellKey && (activeClient.retell?.assistants?.length || activeClient.retell?.assistantId)
        ? (activeClient.retell?.assistants?.length ? activeClient.retell.assistants : [{ id: activeClient.retell.assistantId, name: activeClient.name }])
        : []
    } else {
      vapiAssts = (credentials.vapi?.assistants || []).filter(a => a.id?.trim())
      retellAgents = (credentials.retell?.agents || []).filter(a => a.id?.trim())
    }

    const vapiValid = vapiKey && vapiAssts.length > 0 && vapiEnabled
    const retellValid = retellKey && retellAgents.length > 0 && retellEnabled

    if (!vapiValid && !retellValid) {
      if (mountedRef.current) {
        setAllCalls([]);
        setAnalytics(computeAnalytics([]));
        setLoading(false);
        setErrors({ vapi: 'No API credentials configured', retell: 'No API credentials configured' });
      }
      return;
    }

    const shouldFetchVapi = vapiValid && (!providerKey || providerKey === "all" || providerKey === "vapi");
    const shouldFetchRetell = retellValid && (!providerKey || providerKey === "all" || providerKey === "retell");

    const vapiFilters = {
      limit: 100,
      createdAtGt: toISO(dateFrom),
      createdAtLt: toISO(dateTo),
    };
    const retellFilters = {
      limit: 100,
      startTimestamp: toUnixMs(dateFrom),
      endTimestamp: toUnixMs(dateTo),
    };

    const promises = [];
    let vapiFetchErrors = []
    let retellFetchError = null

    if (shouldFetchVapi) {
      for (const asst of vapiAssts) {
        promises.push(
          fetchVapiCalls(vapiKey, asst.id, vapiFilters)
            .then(raw => raw.map(c => ({ ...transformVapiCall(c), _assistantName: asst.name || asst.id })))
            .catch(err => {
              vapiFetchErrors.push(`${asst.name || asst.id}: ${err.message}`)
              return []
            })
        )
      }
    }
    if (shouldFetchRetell) {
      promises.push(
        fetchRetellCalls(retellKey, retellAgents.map(a => a.id), retellFilters)
          .then(raw => {
            const agentMap = Object.fromEntries(retellAgents.map(a => [a.id, a.name || a.id]))
            return raw.map(c => ({ ...transformRetellCall(c), _agentName: agentMap[c.agentId] || c.agentId || 'Unknown' }))
          })
          .catch(err => {
            retellFetchError = err.message
            return []
          })
      )
    }

    ;(async () => {
      const results = await Promise.all(promises)
      const merged = results.flat().sort((a, b) => {
        const ta = a.startedAt ? new Date(a.startedAt).getTime() : 0;
        const tb = b.startedAt ? new Date(b.startedAt).getTime() : 0;
        return tb - ta;
      });
      if (mountedRef.current) {
        const newErrors = { vapi: null, retell: null };
        if (shouldFetchVapi) {
          if (vapiFetchErrors.length > 0) {
            newErrors.vapi = vapiFetchErrors.join(' | ')
          } else if (merged.filter(c => c.provider === 'vapi').length === 0) {
            newErrors.vapi = 'No VAPI calls returned'
          }
        }
        if (shouldFetchRetell) {
          if (retellFetchError) {
            newErrors.retell = retellFetchError
          } else if (merged.filter(c => c.provider === 'retell').length === 0) {
            newErrors.retell = 'No Retell calls returned'
          }
        }
        setAllCalls(merged);
        setAnalytics(computeAnalytics(merged));
        setErrors(newErrors);
        setLoading(false);
      }
    })()

    return () => { mountedRef.current = false };
  }, [vapiKey, vapiAsstsKey, vapiEnabled, retellKey, retellAgentsKey, retellEnabled, dateFromKey, dateToKey, providerKey, refreshKey]);

  const isDemoMode = !vapiKey && !retellKey;

  return {
    allCalls,
    analytics,
    loading,
    errors,
    isDemoMode,
    refresh: () => setRefreshKey(k => k + 1),
  };
}
