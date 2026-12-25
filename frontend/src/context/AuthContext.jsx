import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import apiClient, {
  clearStoredTokens,
  getStoredTokens,
  registerAuthExpiredHandler,
  setStoredTokens,
} from '../api/client'

const AuthContext = createContext(null)

export function getDashboardPathForRole(role) {
  if (role === 'admin') return '/admin'
  if (role === 'trainer') return '/trainer'
  return '/member'
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const handleClearSession = useCallback(() => {
    clearStoredTokens()
    setUser(null)
  }, [])

  useEffect(() => {
    registerAuthExpiredHandler(handleClearSession)
  }, [handleClearSession])

  const refreshProfile = useCallback(async () => {
    const res = await apiClient.get('/auth/profile/')
    setUser(res.data)
    return res.data
  }, [])

  // Hydrate authenticated session on initial load
  useEffect(() => {
    const { access, refresh } = getStoredTokens()
    if (!access && !refresh) {
      setLoading(false)
      return
    }
    refreshProfile()
      .catch(() => handleClearSession())
      .finally(() => setLoading(false))
  }, [refreshProfile, handleClearSession])

  const login = useCallback(async (email, password) => {
    const res = await apiClient.post('/auth/login/', { email, password })
    setStoredTokens({ access: res.data.access, refresh: res.data.refresh })
    setUser(res.data.user)
    return res.data.user
  }, [])

  const register = useCallback(async (payload) => {
    const res = await apiClient.post('/auth/register/', payload)
    setStoredTokens({ access: res.data.access, refresh: res.data.refresh })
    setUser(res.data.user)
    return res.data.user
  }, [])

  const logout = useCallback(async () => {
    const { refresh } = getStoredTokens()
    try {
      if (refresh) {
        await apiClient.post('/auth/logout/', { refresh })
      }
    } catch {
      // Clear local session even if refresh token already expired/blacklisted
    } finally {
      handleClearSession()
    }
  }, [handleClearSession])

  const updateProfile = useCallback(async (payload) => {
    const res = await apiClient.patch('/auth/profile/', payload)
    setUser(res.data.user)
    return res.data
  }, [])

  const deleteProfilePhoto = useCallback(async () => {
    const res = await apiClient.delete('/auth/profile/photo/')
    setUser(res.data.user)
    return res.data
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshProfile,
        updateProfile,
        deleteProfilePhoto,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
