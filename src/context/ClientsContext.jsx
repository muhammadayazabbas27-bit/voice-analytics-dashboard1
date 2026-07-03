import { createContext, useContext, useState, useCallback, useEffect } from 'react'

const STORAGE_KEY = 'voice_analytics_clients'

function generateId() {
  return 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

const ClientsContext = createContext(null)

export function ClientsProvider({ children }) {
  const [clients, setClients] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : []
    } catch { return [] }
  })

  const [activeClientId, setActiveClientId] = useState(null)

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(clients)) } catch {}
  }, [clients])

  const addClient = useCallback((data) => {
    const client = {
      id: generateId(),
      ...data,
      active: true,
      createdAt: Date.now(),
    }
    setClients(prev => [...prev, client])
    return client
  }, [])

  const updateClient = useCallback((id, data) => {
    setClients(prev => prev.map(c => c.id === id ? { ...c, ...data } : c))
  }, [])

  const deleteClient = useCallback((id) => {
    setClients(prev => prev.filter(c => c.id !== id))
  }, [])

  const activeClient = activeClientId
    ? clients.find(c => c.id === activeClientId) || null
    : null

  return (
    <ClientsContext.Provider value={{
      clients,
      addClient,
      updateClient,
      deleteClient,
      activeClientId,
      setActiveClientId,
      activeClient,
      getClient: useCallback((id) => clients.find(c => c.id === id) || null, [clients]),
    }}>
      {children}
    </ClientsContext.Provider>
  )
}

export function useClients() {
  const ctx = useContext(ClientsContext)
  if (!ctx) throw new Error('useClients must be used within ClientsProvider')
  return ctx
}
