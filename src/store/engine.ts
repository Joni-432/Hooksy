import type { AppState, Attempt, Delivery, Endpoint, EventRecord } from '../types'
import { matchesEventType } from '../lib/format'
import { uid } from '../lib/ids'

function requestHeaders(event: EventRecord, deliveryId: string, attempt: number) {
  return {
    'Content-Type': 'application/json',
    'Hooksy-Attempt': String(attempt),
    'Hooksy-Delivery-Id': deliveryId,
    'Hooksy-Event-Id': event.id,
    'Hooksy-Event-Type': event.type,
    'Hooksy-Signature': `t=${Math.floor(Date.now() / 1000)},v1=demo${attempt}`,
    'Hooksy-Timestamp': String(Math.floor(Date.now() / 1000)),
    'User-Agent': 'Hooksy/1.0 (+https://hooksy.dev)',
  }
}

function simulateAttempt(endpoint: Endpoint, attemptNumber: number, forceSucceed = false) {
  if (forceSucceed || endpoint.behavior === 'succeed') {
    return {
      outcome: 'Succeeded' as const,
      httpStatus: 200,
      errorType: null,
      durationMs: 48 + Math.round(Math.random() * 40),
      responseBody: '{"ok":true}',
      errorMessage: null,
    }
  }
  if (endpoint.behavior === 'recover' && attemptNumber >= 3) {
    return {
      outcome: 'Succeeded' as const,
      httpStatus: 200,
      errorType: null,
      durationMs: 62,
      responseBody: '{"ok":true,"recovered":true}',
      errorMessage: null,
    }
  }
  const status = endpoint.behavior === 'fail' ? 500 : attemptNumber === 1 ? 503 : 502
  return {
    outcome: 'Failed' as const,
    httpStatus: status,
    errorType: 'http_error',
    durationMs: 16 + attemptNumber,
    responseBody: endpoint.behavior === 'fail' ? 'erp unavailable' : '{"error":"temporary"}',
    errorMessage: `destination responded with HTTP ${status}`,
  }
}

export function applyAttempt(state: AppState, deliveryId: string, now = new Date()): AppState {
  const delivery = state.deliveries.find((item) => item.id === deliveryId)
  if (!delivery || delivery.status === 'succeeded' || delivery.status === 'dead') return state
  const endpoint = state.endpoints.find((item) => item.id === delivery.endpointId)
  const event = state.events.find((item) => item.id === delivery.eventId)
  if (!endpoint || !event) return state

  const number = delivery.attemptCount + 1
  const result = simulateAttempt(endpoint, number, delivery.forceSucceed)
  const attempt: Attempt = {
    id: uid('att'),
    deliveryId,
    number,
    outcome: result.outcome,
    httpStatus: result.httpStatus,
    errorType: result.errorType,
    durationMs: result.durationMs,
    createdAt: now.toISOString(),
    requestHeaders: requestHeaders(event, deliveryId, number),
    responseHeaders: {
      'Content-Type': 'application/json',
      Date: now.toUTCString(),
    },
    responseBody: result.responseBody,
    errorMessage: result.errorMessage,
  }

  let status: Delivery['status'] = 'retrying'
  let completedAt: string | null = null
  let nextAttemptAt: string | null = null

  if (result.outcome === 'Succeeded') {
    status = 'succeeded'
    completedAt = now.toISOString()
  } else if (number >= delivery.maxAttempts) {
    status = 'dead'
    completedAt = now.toISOString()
  } else {
    const delayMs = Math.min(8000, 2000 * 2 ** (number - 1))
    nextAttemptAt = new Date(now.getTime() + delayMs).toISOString()
  }

  return {
    ...state,
    attempts: [...state.attempts, attempt],
    deliveries: state.deliveries.map((item) =>
      item.id === deliveryId
        ? {
            ...item,
            status,
            attemptCount: number,
            lastStatus: result.httpStatus,
            completedAt,
            nextAttemptAt,
          }
        : item,
    ),
  }
}

export function tickDeliveries(state: AppState, now = new Date()): AppState {
  let next = state
  const due = state.deliveries.filter((delivery) => {
    if (delivery.status === 'pending') return true
    if (delivery.status === 'retrying' && delivery.nextAttemptAt) {
      return new Date(delivery.nextAttemptAt).getTime() <= now.getTime()
    }
    return false
  })
  for (const delivery of due) {
    next = applyAttempt(next, delivery.id, now)
  }
  return next
}

export function ingestEvent(
  state: AppState,
  input: {
    projectId: string
    type: string
    payload: Record<string, unknown>
    idempotencyKey: string
    source?: string
  },
): { state: AppState; event: EventRecord; duplicate: boolean } {
  const existing = state.events.find(
    (event) => event.projectId === input.projectId && event.idempotencyKey === input.idempotencyKey,
  )
  if (existing) return { state, event: existing, duplicate: true }

  const now = new Date().toISOString()
  const event: EventRecord = {
    id: uid('evt'),
    projectId: input.projectId,
    type: input.type,
    payload: input.payload,
    receivedAt: now,
    source: input.source ?? 'dashboard',
    idempotencyKey: input.idempotencyKey,
  }

  const targets = state.endpoints.filter(
    (endpoint) =>
      endpoint.projectId === input.projectId &&
      endpoint.enabled &&
      matchesEventType(endpoint.eventTypes, input.type),
  )

  const deliveries: Delivery[] = targets.map((endpoint) => ({
    id: uid('dlv'),
    eventId: event.id,
    endpointId: endpoint.id,
    projectId: input.projectId,
    status: 'pending',
    attemptCount: 0,
    maxAttempts: endpoint.maxAttempts,
    lastStatus: null,
    createdAt: now,
    completedAt: null,
    nextAttemptAt: now,
  }))

  return {
    state: {
      ...state,
      events: [event, ...state.events],
      deliveries: [...deliveries, ...state.deliveries],
    },
    event,
    duplicate: false,
  }
}

export function replayDelivery(state: AppState, deliveryId: string): AppState {
  const delivery = state.deliveries.find((item) => item.id === deliveryId)
  if (!delivery) return state
  const now = new Date().toISOString()
  return {
    ...state,
    deliveries: state.deliveries.map((item) =>
      item.id === deliveryId
        ? {
            ...item,
            status: 'pending',
            maxAttempts: item.attemptCount + 3,
            nextAttemptAt: now,
            completedAt: null,
            forceSucceed: true,
          }
        : item,
    ),
  }
}

export function eventStatus(state: AppState, eventId: string) {
  const related = state.deliveries.filter((item) => item.eventId === eventId)
  if (related.length === 0) return { status: 'Delivered' as const, delivered: 0, total: 0 }
  const delivered = related.filter((item) => item.status === 'succeeded').length
  const failed = related.some((item) => item.status === 'dead' || item.status === 'failed')
  const pending = related.some((item) => item.status === 'pending' || item.status === 'retrying')
  return {
    status: pending ? ('Pending' as const) : failed ? ('Failed' as const) : ('Delivered' as const),
    delivered,
    total: related.length,
  }
}

export function endpointHealth(state: AppState, endpointId: string) {
  const related = state.deliveries.filter((item) => item.endpointId === endpointId)
  if (related.some((item) => item.status === 'dead')) return 'Failing' as const
  if (related.some((item) => item.status === 'retrying' || item.status === 'pending')) return 'Degraded' as const
  const recent = related.slice(0, 8)
  if (recent.length && recent.every((item) => item.status === 'succeeded')) return 'Healthy' as const
  if (related.some((item) => item.status === 'failed')) return 'Degraded' as const
  return 'Healthy' as const
}
