export type EndpointHealth = 'Healthy' | 'Degraded' | 'Failing'
export type EventStatus = 'Delivered' | 'Failed' | 'Pending'
export type DeliveryStatus = 'succeeded' | 'failed' | 'retrying' | 'dead' | 'pending'
export type AttemptOutcome = 'Succeeded' | 'Failed'

export interface User {
  id: string
  name: string
  email: string
  password: string
}

export interface Project {
  id: string
  name: string
  createdAt: string
}

export interface Endpoint {
  id: string
  projectId: string
  url: string
  description: string
  eventTypes: string[]
  maxAttempts: number
  timeoutMs: number
  enabled: boolean
  signingSecret: string
  createdAt: string
  behavior: 'succeed' | 'recover' | 'fail'
}

export interface EventRecord {
  id: string
  projectId: string
  type: string
  payload: Record<string, unknown>
  receivedAt: string
  source: string
  idempotencyKey: string
}

export interface Delivery {
  id: string
  eventId: string
  endpointId: string
  projectId: string
  status: DeliveryStatus
  attemptCount: number
  maxAttempts: number
  lastStatus: number | null
  createdAt: string
  completedAt: string | null
  nextAttemptAt: string | null
  forceSucceed?: boolean
}

export interface Attempt {
  id: string
  deliveryId: string
  number: number
  outcome: AttemptOutcome
  httpStatus: number | null
  errorType: string | null
  durationMs: number
  createdAt: string
  requestHeaders: Record<string, string>
  responseHeaders: Record<string, string>
  responseBody: string
  errorMessage: string | null
}

export interface ApiKey {
  id: string
  projectId: string
  name: string
  prefix: string
  secret: string
  createdAt: string
  revokedAt: string | null
}

export interface Settings {
  displayName: string
  email: string
  timezone: string
  notifyFailures: boolean
}

export interface AppState {
  users: User[]
  sessionUserId: string | null
  currentProjectId: string
  projects: Project[]
  endpoints: Endpoint[]
  events: EventRecord[]
  deliveries: Delivery[]
  attempts: Attempt[]
  apiKeys: ApiKey[]
  settings: Settings
}
