import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { createSeedState, DEMO_EMAIL, DEMO_PASSWORD } from '../data/seed'
import { destinationError } from '../lib/ssrf'
import { uid } from '../lib/ids'
import type { AppState, Endpoint, Project } from '../types'
import { ingestEvent, replayDelivery, tickDeliveries } from './engine'

const STORAGE_KEY = 'hooksy-state-v2'

interface StoreValue {
  state: AppState
  toast: string | null
  setToast: (value: string | null) => void
  login: (email: string, password: string) => string | null
  register: (name: string, email: string, password: string) => string | null
  loginDemo: () => void
  logout: () => void
  setProject: (id: string) => void
  createProject: (name: string) => void
  addEndpoint: (input: Omit<Endpoint, 'id' | 'createdAt' | 'signingSecret' | 'behavior'> & { behavior?: Endpoint['behavior'] }) => string | null
  createApiKey: (name: string) => string
  revokeApiKey: (id: string) => void
  saveSettings: (settings: AppState['settings']) => void
  sendSampleEvent: () => { duplicate: boolean; eventId: string }
  sendDuplicateEvent: () => { duplicate: boolean; eventId: string }
  replayOne: (deliveryId: string) => void
  replayAll: () => void
  resetDemo: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createSeedState()
    return JSON.parse(raw) as AppState
  } catch {
    return createSeedState()
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setState((current) => tickDeliveries(current))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const login = useCallback((email: string, password: string) => {
    const user = state.users.find((item) => item.email === email && item.password === password)
    if (!user) return 'Email or password is incorrect.'
    setState((current) => ({ ...current, sessionUserId: user.id }))
    return null
  }, [state.users])

  const register = useCallback((name: string, email: string, password: string) => {
    if (state.users.some((item) => item.email === email)) return 'An account with that email already exists.'
    const user = { id: uid('user'), name, email, password }
    setState((current) => ({
      ...current,
      users: [...current.users, user],
      sessionUserId: user.id,
      settings: { ...current.settings, displayName: name, email },
    }))
    return null
  }, [state.users])

  const loginDemo = useCallback(() => {
    const user = state.users.find((item) => item.email === DEMO_EMAIL)
    if (user) {
      setState((current) => ({ ...current, sessionUserId: user.id }))
      return
    }
    setState((current) => ({
      ...current,
      users: [...current.users, { id: 'user_maya', name: 'Maya Chen', email: DEMO_EMAIL, password: DEMO_PASSWORD }],
      sessionUserId: 'user_maya',
    }))
  }, [state.users])

  const logout = useCallback(() => {
    setState((current) => ({ ...current, sessionUserId: null }))
  }, [])

  const setProject = useCallback((id: string) => {
    setState((current) => ({ ...current, currentProjectId: id }))
  }, [])

  const createProject = useCallback((name: string) => {
    const project: Project = { id: uid('proj'), name, createdAt: new Date().toISOString() }
    setState((current) => ({
      ...current,
      projects: [...current.projects, project],
      currentProjectId: project.id,
    }))
    setToast(`Created project ${name}`)
  }, [])

  const addEndpoint: StoreValue['addEndpoint'] = useCallback((input) => {
    const blocked = destinationError(input.url)
    if (blocked) return blocked
    const endpoint: Endpoint = {
      ...input,
      id: uid('ep'),
      createdAt: new Date().toISOString(),
      signingSecret: `whsec_${uid()}`,
      behavior: input.behavior ?? 'succeed',
    }
    setState((current) => ({ ...current, endpoints: [...current.endpoints, endpoint] }))
    setToast('Endpoint created')
    return null
  }, [])

  const createApiKey = useCallback((name: string) => {
    const secret = `hk_live_${crypto.randomUUID().replace(/-/g, '').slice(0, 24)}`
    setState((current) => ({
      ...current,
      apiKeys: [
        {
          id: uid('key'),
          projectId: current.currentProjectId,
          name,
          prefix: secret.slice(0, 12),
          secret,
          createdAt: new Date().toISOString(),
          revokedAt: null,
        },
        ...current.apiKeys,
      ],
    }))
    setToast('API key created. Copy it now.')
    return secret
  }, [])

  const revokeApiKey = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      apiKeys: current.apiKeys.map((key) =>
        key.id === id ? { ...key, revokedAt: new Date().toISOString() } : key,
      ),
    }))
    setToast('API key revoked')
  }, [])

  const saveSettings = useCallback((settings: AppState['settings']) => {
    setState((current) => ({ ...current, settings }))
    setToast('Settings saved')
  }, [])

  const sendSampleEvent = useCallback(() => {
    const ingested = ingestEvent(state, {
      projectId: state.currentProjectId,
      type: 'order.created',
      payload: {
        type: 'order.created',
        data: { order_id: `ord_${Math.floor(Math.random() * 90000 + 10000)}`, amount: 89.9, currency: 'EUR' },
      },
      idempotencyKey: uid('idem'),
    })
    setState(ingested.state)
    setToast('Event accepted. Deliveries are queued.')
    return { duplicate: ingested.duplicate, eventId: ingested.event.id }
  }, [state])

  const sendDuplicateEvent = useCallback(() => {
    const ingested = ingestEvent(state, {
      projectId: state.currentProjectId,
      type: 'order.created',
      payload: {
        type: 'order.created',
        data: { order_id: 'ord_14989', amount: 89.9, currency: 'EUR' },
      },
      idempotencyKey: 'demo-ord_14989',
      source: 'api',
    })
    setState(ingested.state)
    return { duplicate: ingested.duplicate, eventId: ingested.event.id }
  }, [state])

  const replayOne = useCallback((deliveryId: string) => {
    setState((current) => replayDelivery(current, deliveryId))
    setToast('Dead letter queued for replay')
  }, [])

  const replayAll = useCallback(() => {
    setState((current) => {
      const dead = current.deliveries.filter(
        (item) => item.projectId === current.currentProjectId && item.status === 'dead',
      )
      return dead.reduce((next, item) => replayDelivery(next, item.id), current)
    })
    setToast('All dead letters queued for replay')
  }, [])

  const resetDemo = useCallback(() => {
    const seed = createSeedState()
    setState({ ...seed, sessionUserId: state.sessionUserId })
    setToast('Demo data restored')
  }, [state.sessionUserId])

  const value = useMemo(
    () => ({
      state,
      toast,
      setToast,
      login,
      register,
      loginDemo,
      logout,
      setProject,
      createProject,
      addEndpoint,
      createApiKey,
      revokeApiKey,
      saveSettings,
      sendSampleEvent,
      sendDuplicateEvent,
      replayOne,
      replayAll,
      resetDemo,
    }),
    [
      state,
      toast,
      login,
      register,
      loginDemo,
      logout,
      setProject,
      createProject,
      addEndpoint,
      createApiKey,
      revokeApiKey,
      saveSettings,
      sendSampleEvent,
      sendDuplicateEvent,
      replayOne,
      replayAll,
      resetDemo,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const value = useContext(StoreContext)
  if (!value) throw new Error('useStore must be used within StoreProvider')
  return value
}

export function useCurrentUser() {
  const { state } = useStore()
  return state.users.find((user) => user.id === state.sessionUserId) ?? null
}

export function useProjectData() {
  const { state } = useStore()
  const project = state.projects.find((item) => item.id === state.currentProjectId) ?? state.projects[0]
  return {
    project,
    endpoints: state.endpoints.filter((item) => item.projectId === project.id),
    events: state.events.filter((item) => item.projectId === project.id),
    deliveries: state.deliveries.filter((item) => item.projectId === project.id),
    apiKeys: state.apiKeys.filter((item) => item.projectId === project.id),
  }
}
