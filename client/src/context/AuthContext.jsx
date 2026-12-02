import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'
import { authApi } from '../api/endpoints'
import { AuthContext } from './authContextValue'

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [token, setToken] = useState(() => localStorage.getItem('cs_token'))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('cs_token')))
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('cs_theme') === 'dark')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    localStorage.setItem('cs_theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  const logout = useCallback(() => {
    localStorage.removeItem('cs_token')
    setToken(null)
    setUser(null)
    setLoading(false)
    queryClient.clear()
  }, [queryClient])

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem('cs_token')
    if (!activeToken) {
      setUser(null)
      setLoading(false)
      return null
    }
    try {
      const me = await authApi.me()
      setUser(me)
      return me
    } catch {
      logout()
      return null
    } finally {
      setLoading(false)
    }
  }, [logout])

  useEffect(() => {
    if (!token) return undefined
    let active = true
    authApi
      .me()
      .then((me) => {
        if (active) {
          setUser(me)
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) logout()
      })
    return () => {
      active = false
    }
  }, [token, logout])

  useEffect(() => {
    const onUnauthorized = () => logout()
    window.addEventListener('cs:unauthorized', onUnauthorized)
    return () => window.removeEventListener('cs:unauthorized', onUnauthorized)
  }, [logout])

  const login = useCallback((nextToken, nextUser) => {
    localStorage.setItem('cs_token', nextToken)
    setToken(nextToken)
    setUser(nextUser)
    setLoading(false)
  }, [])

  const toggleTheme = useCallback(() => {
    setDarkMode((prev) => !prev)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'ADMIN',
        darkMode,
        toggleTheme,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
