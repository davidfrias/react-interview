import { useCallback, useEffect, useRef, useState } from 'react'
import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr'

/**
 * Reconnection backoff (ms) handed to SignalR's automatic reconnect. The first
 * three retries are immediate to ride out brief network blips, then it backs
 * off to 1s / 3s / 5s. After the list is exhausted the connection closes.
 */
const RECONNECT_DELAYS = [0, 0, 0, 1000, 3000, 5000]

export type SignalRState =
  | 'Connecting'
  | 'Connected'
  | 'Disconnected'
  | 'Reconnecting'

/** A hub-event handler. The payload shape is known by the caller. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type HubCallback = (...args: any[]) => void

export interface UseSignalRResult {
  /** The underlying connection, or null before the first connect. */
  connection: HubConnection | null
  connectionState: SignalRState
  isConnected: boolean
  /** Start the connection. Safe to call repeatedly; no-ops if already live. */
  connect: () => Promise<void>
  /** Stop the connection and tear down handlers. */
  disconnect: () => Promise<void>
  /** Join a hub group, e.g. `todo-42`. Requires an active connection. */
  joinGroup: (groupName: string) => Promise<void>
  /** Leave a previously joined hub group. */
  leaveGroup: (groupName: string) => Promise<void>
  /** Subscribe to a hub event. Returns nothing; pair with {@link off}. */
  on: (eventName: string, callback: HubCallback) => void
  /** Unsubscribe from a hub event. Omit `callback` to remove all handlers. */
  off: (eventName: string, callback?: HubCallback) => void
}

/**
 * Manages a single SignalR hub connection with automatic reconnection and
 * React-friendly lifecycle handling. The connection is created lazily on the
 * first {@link connect} call and torn down automatically on unmount.
 *
 * Designed to be reusable across hubs — pass any hub URL.
 *
 * @param hubUrl Relative or absolute hub URL, e.g. `/hubs/todo-completion`.
 */
export function useSignalR(hubUrl: string): UseSignalRResult {
  const connectionRef = useRef<HubConnection | null>(null)
  const [connectionState, setConnectionState] =
    useState<SignalRState>('Disconnected')
  // A connect() promise in flight, so concurrent callers await the same start.
  const startPromiseRef = useRef<Promise<void> | null>(null)

  /** Lazily build the connection so handlers survive reconnects. */
  const getConnection = useCallback((): HubConnection => {
    if (connectionRef.current) return connectionRef.current

    const connection = new HubConnectionBuilder()
      .withUrl(hubUrl)
      .withAutomaticReconnect(RECONNECT_DELAYS)
      .configureLogging(LogLevel.Warning)
      .build()

    connection.onreconnecting(() => setConnectionState('Reconnecting'))
    connection.onreconnected(() => setConnectionState('Connected'))
    connection.onclose(() => setConnectionState('Disconnected'))

    connectionRef.current = connection
    return connection
  }, [hubUrl])

  const connect = useCallback(async () => {
    const connection = getConnection()
    if (connection.state === HubConnectionState.Connected) return
    // Coalesce concurrent connect() calls into one start.
    if (startPromiseRef.current) return startPromiseRef.current

    setConnectionState('Connecting')
    const promise = connection
      .start()
      .then(() => setConnectionState('Connected'))
      .catch((err) => {
        setConnectionState('Disconnected')
        throw err
      })
      .finally(() => {
        startPromiseRef.current = null
      })

    startPromiseRef.current = promise
    return promise
  }, [getConnection])

  const disconnect = useCallback(async () => {
    const connection = connectionRef.current
    if (!connection) return
    await connection.stop()
    setConnectionState('Disconnected')
  }, [])

  const joinGroup = useCallback(async (groupName: string) => {
    const connection = connectionRef.current
    if (connection?.state !== HubConnectionState.Connected) {
      throw new Error('Cannot join a group without an active connection.')
    }
    // The hub binds the todo list id as an int, so send a number — a string
    // ("1") fails server-side model binding and rejects the invocation.
    await connection.invoke('JoinTodoGroup', Number(groupName))
  }, [])

  const leaveGroup = useCallback(async (groupName: string) => {
    const connection = connectionRef.current
    if (connection?.state !== HubConnectionState.Connected) return
    await connection.invoke('LeaveTodoGroup', Number(groupName))
  }, [])

  const on = useCallback(
    (eventName: string, callback: HubCallback) => {
      getConnection().on(eventName, callback)
    },
    [getConnection],
  )

  const off = useCallback((eventName: string, callback?: HubCallback) => {
    if (callback) connectionRef.current?.off(eventName, callback)
    else connectionRef.current?.off(eventName)
  }, [])

  // Tear the connection down on unmount so we never leak a socket.
  useEffect(() => {
    return () => {
      const connection = connectionRef.current
      connectionRef.current = null
      void connection?.stop()
    }
  }, [])

  return {
    connection: connectionRef.current,
    connectionState,
    isConnected: connectionState === 'Connected',
    connect,
    disconnect,
    joinGroup,
    leaveGroup,
    on,
    off,
  }
}
