import { useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { SOCKET_URL } from '../api/axios'
import { useAuth } from './useAuth'

export function useSocket() {
  const { token, isAuthenticated } = useAuth()
  const [socketState, setSocketState] = useState({ token: null, socket: null, connected: false })

  useEffect(() => {
    if (!isAuthenticated || !token) return undefined

    const instance = io(SOCKET_URL, {
      auth: { token },
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    })

    instance.on('connect', () => {
      setSocketState({ token, socket: instance, connected: true })
    })
    instance.on('disconnect', () => {
      setSocketState((prev) =>
        prev.socket === instance ? { ...prev, connected: false } : prev
      )
    })

    return () => {
      instance.disconnect()
      setSocketState((prev) =>
        prev.socket === instance ? { token: null, socket: null, connected: false } : prev
      )
    }
  }, [isAuthenticated, token])

  const active = isAuthenticated && token && socketState.token === token
  return {
    socket: active ? socketState.socket : null,
    connected: active ? socketState.connected : false,
  }
}
