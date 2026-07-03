import { createContext, useContext, useState, useCallback } from 'react'

const ROLE_KEY = 'voice_analytics_role'
const PWD_KEY = 'voice_analytics_admin_pwd'
const DEFAULT_PWD = 'admin123' // ⚠ CHANGE THIS before deploying publicly

const RoleContext = createContext(null)

export function RoleProvider({ children }) {
  const [role, setRoleState] = useState(() => {
    try { return localStorage.getItem(ROLE_KEY) || null }
    catch { return null }
  })

  const setRole = useCallback((r) => {
    setRoleState(r)
    try {
      if (r) localStorage.setItem(ROLE_KEY, r)
      else localStorage.removeItem(ROLE_KEY)
    } catch {}
  }, [])

  const clearRole = useCallback(() => {
    setRoleState(null)
    try { localStorage.removeItem(ROLE_KEY) } catch {}
  }, [setRoleState])

  const isLoggedIn = role !== null
  const isAdmin = role === 'admin'
  const isClient = role === 'client'

  function getAdminPassword() {
    try {
      const stored = localStorage.getItem(PWD_KEY)
      if (stored) return stored
      localStorage.setItem(PWD_KEY, DEFAULT_PWD)
      return DEFAULT_PWD
    } catch { return DEFAULT_PWD }
  }

  function setAdminPassword(pwd) {
    try { localStorage.setItem(PWD_KEY, pwd) } catch {}
  }

  return (
    <RoleContext.Provider value={{ role, setRole, clearRole, isLoggedIn, isAdmin, isClient, getAdminPassword, setAdminPassword }}>
      {children}
    </RoleContext.Provider>
  )
}

export function useRole() {
  const ctx = useContext(RoleContext)
  if (!ctx) throw new Error('useRole must be used within RoleProvider')
  return ctx
}
