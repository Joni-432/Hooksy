import type { AppState, Attempt, Delivery, Endpoint, EventRecord } from '../types'
import { hoursAgo } from '../lib/format'

const PROJECT_ID = 'proj_acme'
const USER_ID = 'user_maya'

function headers(eventId: string, eventType: string, attempt: number, deliveryId: string, createdAt: string) {
  const timestamp = Math.floor(new Date(createdAt).getTime() / 1000)
  return {
    'Content-Type': 'application/json',
    'Hooksy-Attempt': String(attempt),
    'Hooksy-Delivery-Id': deliveryId,
    'Hooksy-Event-Id': eventId,
    'Hooksy-Event-Type': eventType,
    'Hooksy-Signature': `t=${timestamp},v1=c5931a8e2b`,
    'Hooksy-Timestamp': String(timestamp),
    'User-Agent': 'Hooksy/1.0 (+https://hooksy.dev)',
  }
}

function okHeaders() {
  return {
    'Content-Type': 'application/json',
    Date: new Date().toUTCString(),
  }
}

export function createSeedState(): AppState {
  const endpoints: Endpoint[] = [
    {
      id: 'ep_fulfil',
      projectId: PROJECT_ID,
      url: 'https://fulfilment.acme.example/hooks',
      description: 'Order fulfilment service',
      eventTypes: ['order.created', 'order.paid', 'order.shipped'],
      maxAttempts: 8,
      timeoutMs: 10000,
      enabled: true,
      signingSecret: 'whsec_fulfil_demo_only',
      createdAt: hoursAgo(72),
      behavior: 'succeed',
    },
    {
      id: 'ep_recover',
      projectId: PROJECT_ID,
      url: 'https://recover.acme.example/hooks',
      description: 'Receiver that fails twice, then recovers',
      eventTypes: ['order.created', 'order.*'],
      maxAttempts: 5,
      timeoutMs: 10000,
      enabled: true,
      signingSecret: 'whsec_recover_demo_only',
      createdAt: hoursAgo(70),
      behavior: 'recover',
    },
    {
      id: 'ep_erp',
      projectId: PROJECT_ID,
      url: 'https://erp.legacy.example/status',
      description: 'Legacy ERP that always fails',
      eventTypes: ['payment.failed', 'order.created'],
      maxAttempts: 3,
      timeoutMs: 8000,
      enabled: true,
      signingSecret: 'whsec_erp_demo_only',
      createdAt: hoursAgo(68),
      behavior: 'fail',
    },
  ]

  const events: EventRecord[] = [
    {
      id: 'evt_order_live',
      projectId: PROJECT_ID,
      type: 'order.created',
      payload: {
        id: 'evt_order_live',
        type: 'order.created',
        data: { order_id: 'ord_14989', amount: 89.9, currency: 'EUR' },
      },
      receivedAt: hoursAgo(0, 2),
      source: 'api',
      idempotencyKey: 'demo-ord_14989',
    },
    {
      id: 'evt_pay_1',
      projectId: PROJECT_ID,
      type: 'payment.failed',
      payload: { id: 'evt_pay_1', type: 'payment.failed', data: { payment_id: 'pay_204', reason: 'card_declined' } },
      receivedAt: hoursAgo(0, 1),
      source: 'api',
      idempotencyKey: 'pay-204',
    },
    {
      id: 'evt_pay_2',
      projectId: PROJECT_ID,
      type: 'payment.failed',
      payload: { id: 'evt_pay_2', type: 'payment.failed', data: { payment_id: 'pay_188', reason: 'insufficient_funds' } },
      receivedAt: hoursAgo(0, 4),
      source: 'api',
      idempotencyKey: 'pay-188',
    },
    {
      id: 'evt_pay_3',
      projectId: PROJECT_ID,
      type: 'payment.failed',
      payload: { id: 'evt_pay_3', type: 'payment.failed', data: { payment_id: 'pay_171', reason: 'expired_card' } },
      receivedAt: hoursAgo(2, 10),
      source: 'api',
      idempotencyKey: 'pay-171',
    },
    {
      id: 'evt_cust_1',
      projectId: PROJECT_ID,
      type: 'customer.created',
      payload: { id: 'evt_cust_1', type: 'customer.created', data: { customer_id: 'cus_91', email: 'lee@example.com' } },
      receivedAt: hoursAgo(3),
      source: 'api',
      idempotencyKey: 'cus-91',
    },
    {
      id: 'evt_paid_1',
      projectId: PROJECT_ID,
      type: 'order.paid',
      payload: { id: 'evt_paid_1', type: 'order.paid', data: { order_id: 'ord_14970', amount: 42 } },
      receivedAt: hoursAgo(5),
      source: 'api',
      idempotencyKey: 'paid-14970',
    },
    {
      id: 'evt_ship_1',
      projectId: PROJECT_ID,
      type: 'order.shipped',
      payload: { id: 'evt_ship_1', type: 'order.shipped', data: { order_id: 'ord_14961', carrier: 'DHL' } },
      receivedAt: hoursAgo(8),
      source: 'api',
      idempotencyKey: 'ship-14961',
    },
    {
      id: 'evt_order_2',
      projectId: PROJECT_ID,
      type: 'order.created',
      payload: { id: 'evt_order_2', type: 'order.created', data: { order_id: 'ord_14940', amount: 19.5, currency: 'EUR' } },
      receivedAt: hoursAgo(11),
      source: 'api',
      idempotencyKey: 'ord-14940',
    },
    {
      id: 'evt_order_3',
      projectId: PROJECT_ID,
      type: 'order.created',
      payload: { id: 'evt_order_3', type: 'order.created', data: { order_id: 'ord_14912', amount: 120, currency: 'EUR' } },
      receivedAt: hoursAgo(14),
      source: 'dashboard',
      idempotencyKey: 'ord-14912',
    },
    {
      id: 'evt_order_4',
      projectId: PROJECT_ID,
      type: 'order.created',
      payload: { id: 'evt_order_4', type: 'order.created', data: { order_id: 'ord_14880', amount: 64, currency: 'EUR' } },
      receivedAt: hoursAgo(18),
      source: 'api',
      idempotencyKey: 'ord-14880',
    },
    {
      id: 'evt_paid_2',
      projectId: PROJECT_ID,
      type: 'order.paid',
      payload: { id: 'evt_paid_2', type: 'order.paid', data: { order_id: 'ord_14880', amount: 64 } },
      receivedAt: hoursAgo(17),
      source: 'api',
      idempotencyKey: 'paid-14880',
    },
    {
      id: 'evt_cust_2',
      projectId: PROJECT_ID,
      type: 'customer.created',
      payload: { id: 'evt_cust_2', type: 'customer.created', data: { customer_id: 'cus_77' } },
      receivedAt: hoursAgo(21),
      source: 'api',
      idempotencyKey: 'cus-77',
    },
  ]

  const deliveries: Delivery[] = []
  const attempts: Attempt[] = []

  function addDelivery(partial: Delivery, attemptRows: Omit<Attempt, 'requestHeaders'>[]) {
    deliveries.push(partial)
    for (const row of attemptRows) {
      const event = events.find((item) => item.id === partial.eventId)!
      attempts.push({
        ...row,
        requestHeaders: headers(event.id, event.type, row.number, partial.id, row.createdAt),
      })
    }
  }

  addDelivery(
    {
      id: 'dlv_live_fulfil',
      eventId: 'evt_order_live',
      endpointId: 'ep_fulfil',
      projectId: PROJECT_ID,
      status: 'succeeded',
      attemptCount: 1,
      maxAttempts: 8,
      lastStatus: 200,
      createdAt: hoursAgo(0, 2),
      completedAt: hoursAgo(0, 2),
      nextAttemptAt: null,
    },
    [
      {
        id: 'att_live_f1',
        deliveryId: 'dlv_live_fulfil',
        number: 1,
        outcome: 'Succeeded',
        httpStatus: 200,
        errorType: null,
        durationMs: 84,
        createdAt: hoursAgo(0, 2),
        responseHeaders: okHeaders(),
        responseBody: '{"ok":true}',
        errorMessage: null,
      },
    ],
  )

  addDelivery(
    {
      id: 'dlv_live_recover',
      eventId: 'evt_order_live',
      endpointId: 'ep_recover',
      projectId: PROJECT_ID,
      status: 'retrying',
      attemptCount: 2,
      maxAttempts: 5,
      lastStatus: 502,
      createdAt: hoursAgo(0, 2),
      completedAt: null,
      nextAttemptAt: new Date(Date.now() + 12_000).toISOString(),
    },
    [
      {
        id: 'att_live_r1',
        deliveryId: 'dlv_live_recover',
        number: 1,
        outcome: 'Failed',
        httpStatus: 503,
        errorType: 'http_error',
        durationMs: 21,
        createdAt: hoursAgo(0, 2),
        responseHeaders: { 'Content-Type': 'application/json' },
        responseBody: '{"error":"unavailable"}',
        errorMessage: 'destination responded with HTTP 503',
      },
      {
        id: 'att_live_r2',
        deliveryId: 'dlv_live_recover',
        number: 2,
        outcome: 'Failed',
        httpStatus: 502,
        errorType: 'http_error',
        durationMs: 18,
        createdAt: hoursAgo(0, 1),
        responseHeaders: { 'Content-Type': 'application/json' },
        responseBody: '{"error":"bad gateway"}',
        errorMessage: 'destination responded with HTTP 502',
      },
    ],
  )

  const deadSeeds = [
    { eventId: 'evt_pay_1', deliveryId: 'dlv_dead_1', hours: 0, minutes: 1 },
    { eventId: 'evt_pay_2', deliveryId: 'dlv_dead_2', hours: 0, minutes: 4 },
    { eventId: 'evt_pay_3', deliveryId: 'dlv_dead_3', hours: 2, minutes: 10 },
  ]

  for (const dead of deadSeeds) {
    const created = hoursAgo(dead.hours, dead.minutes)
    addDelivery(
      {
        id: dead.deliveryId,
        eventId: dead.eventId,
        endpointId: 'ep_erp',
        projectId: PROJECT_ID,
        status: 'dead',
        attemptCount: 3,
        maxAttempts: 3,
        lastStatus: 500,
        createdAt: created,
        completedAt: created,
        nextAttemptAt: null,
      },
      [1, 2, 3].map((n) => ({
        id: `${dead.deliveryId}_a${n}`,
        deliveryId: dead.deliveryId,
        number: n,
        outcome: 'Failed' as const,
        httpStatus: 500,
        errorType: 'http_error',
        durationMs: 30 + n,
        createdAt: created,
        responseHeaders: { 'Content-Type': 'text/plain' },
        responseBody: 'erp unavailable',
        errorMessage: 'destination responded with HTTP 500',
      })),
    )
  }

  const successPairs: Array<[string, string, string, number]> = [
    ['evt_cust_1', 'ep_fulfil', 'dlv_cust_1', 3],
    ['evt_paid_1', 'ep_fulfil', 'dlv_paid_1', 5],
    ['evt_ship_1', 'ep_fulfil', 'dlv_ship_1', 8],
    ['evt_order_2', 'ep_fulfil', 'dlv_ord2_f', 11],
    ['evt_order_2', 'ep_recover', 'dlv_ord2_r', 11],
    ['evt_order_3', 'ep_fulfil', 'dlv_ord3_f', 14],
    ['evt_order_3', 'ep_recover', 'dlv_ord3_r', 14],
    ['evt_order_4', 'ep_fulfil', 'dlv_ord4_f', 18],
    ['evt_paid_2', 'ep_fulfil', 'dlv_paid_2', 17],
    ['evt_cust_2', 'ep_fulfil', 'dlv_cust_2', 21],
  ]

  for (const [eventId, endpointId, deliveryId, hours] of successPairs) {
    const created = hoursAgo(hours)
    addDelivery(
      {
        id: deliveryId,
        eventId,
        endpointId,
        projectId: PROJECT_ID,
        status: 'succeeded',
        attemptCount: 1,
        maxAttempts: 8,
        lastStatus: 200,
        createdAt: created,
        completedAt: created,
        nextAttemptAt: null,
      },
      [
        {
          id: `${deliveryId}_a1`,
          deliveryId,
          number: 1,
          outcome: 'Succeeded',
          httpStatus: 200,
          errorType: null,
          durationMs: 40 + hours,
          createdAt: created,
          responseHeaders: okHeaders(),
          responseBody: '{"ok":true}',
          errorMessage: null,
        },
      ],
    )
  }

  return {
    users: [
      {
        id: USER_ID,
        name: 'Maya Chen',
        email: 'maya@acme.shop',
        password: 'demo',
      },
    ],
    sessionUserId: null,
    currentProjectId: PROJECT_ID,
    projects: [{ id: PROJECT_ID, name: 'Acme Shop', createdAt: hoursAgo(80) }],
    endpoints,
    events,
    deliveries,
    attempts,
    apiKeys: [
      {
        id: 'key_live',
        projectId: PROJECT_ID,
        name: 'Production',
        prefix: 'hk_live_9f3a',
        secret: 'hk_live_9f3a_demo_secret_do_not_use',
        createdAt: hoursAgo(40),
        revokedAt: null,
      },
    ],
    settings: {
      displayName: 'Maya Chen',
      email: 'maya@acme.shop',
      timezone: 'Europe/Budapest',
      notifyFailures: true,
    },
  }
}

export const DEMO_EMAIL = 'maya@acme.shop'
export const DEMO_PASSWORD = 'demo'
