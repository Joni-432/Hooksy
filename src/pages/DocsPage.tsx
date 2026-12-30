import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'

type Method = 'GET' | 'POST'

interface Operation {
  method: Method
  path: string
  summary: string
  description: string
  body?: string
  response: string
}

const groups: { name: string; ops: Operation[] }[] = [
  {
    name: 'Ingestion',
    ops: [
      {
        method: 'POST',
        path: '/events',
        summary: 'Ingest an event',
        description:
          'Accepts a JSON event and returns 202 after the event is stored. Delivery to destinations happens asynchronously. Send Idempotency-Key to make retries safe.',
        body: `{
  "type": "order.created",
  "data": { "order_id": "ord_123", "amount": 49.99 }
}`,
        response: `{
  "id": "evt_...",
  "status": "accepted",
  "deliveries_queued": 2,
  "duplicate": false
}`,
      },
    ],
  },
  {
    name: 'Events',
    ops: [
      {
        method: 'GET',
        path: '/events',
        summary: 'List events',
        description: 'Returns events for the authenticated project, newest first.',
        response: `{ "data": [{ "id": "evt_...", "type": "order.created" }] }`,
      },
      {
        method: 'GET',
        path: '/events/{id}',
        summary: 'Get an event with its deliveries',
        description: 'Returns one event, its payload, and the delivery status for each routed endpoint.',
        response: `{ "id": "evt_...", "type": "order.created", "deliveries": [] }`,
      },
    ],
  },
  {
    name: 'Auth',
    ops: [
      {
        method: 'POST',
        path: '/auth/register',
        summary: 'Create an account and start a session',
        description: 'Registers a user and returns a session token.',
        body: `{ "name": "Maya Chen", "email": "maya@acme.shop", "password": "..." }`,
        response: `{ "token": "...", "user": { "email": "maya@acme.shop" } }`,
      },
      {
        method: 'POST',
        path: '/auth/login',
        summary: 'Sign in',
        description: 'Exchanges email and password for a session token.',
        body: `{ "email": "maya@acme.shop", "password": "..." }`,
        response: `{ "token": "..." }`,
      },
      {
        method: 'POST',
        path: '/auth/logout',
        summary: 'Sign out',
        description: 'Invalidates the current dashboard session.',
        response: `{ "ok": true }`,
      },
      {
        method: 'GET',
        path: '/auth/me',
        summary: 'Current user and session',
        description: 'Returns the signed-in user.',
        response: `{ "id": "user_...", "email": "maya@acme.shop" }`,
      },
    ],
  },
  {
    name: 'Account',
    ops: [
      {
        method: 'GET',
        path: '/account',
        summary: 'Read account profile',
        description: 'Returns display name, email, and notification preferences.',
        response: `{ "name": "Maya Chen", "email": "maya@acme.shop" }`,
      },
      {
        method: 'POST',
        path: '/account',
        summary: 'Update account profile',
        description: 'Saves profile and notification settings.',
        body: `{ "name": "Maya Chen", "notify_failures": true }`,
        response: `{ "ok": true }`,
      },
    ],
  },
]

export function DocsPage() {
  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-800">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-6">
            <div className="rounded-lg bg-zinc-950 px-2 py-1">
              <Logo />
            </div>
            <span className="text-sm text-zinc-500">API reference</span>
          </div>
          <Link to="/dashboard" className="text-sm text-violet-700 hover:underline">
            Open dashboard
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-2 flex items-center gap-2">
          <h1 className="text-3xl font-semibold text-zinc-900">Hooksy API</h1>
          <span className="rounded bg-zinc-200 px-2 py-0.5 text-xs">1.0.0</span>
          <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">OAS 3.0</span>
        </div>
        <p className="text-sm text-zinc-500">/openapi.json</p>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-zinc-600">
          Hooksy is a webhook delivery platform. Your application sends events to the ingestion API. Hooksy stores
          them and delivers them to every subscribed endpoint with HMAC-SHA256 signatures, retries with exponential
          backoff, and a dead-letter queue for permanent failures.
        </p>
        <div className="mt-6 rounded-lg border border-zinc-200 bg-white p-4 text-sm leading-6 text-zinc-600">
          <strong>Authentication.</strong> Ingestion and read-only APIs use <code>Authorization: Bearer hk_...</code>{' '}
          with a project API key. Dashboard APIs use a session cookie or <code>X-CSRF-Token</code>. Errors use{' '}
          <code>{`{"error":{"code","message","fields"},"request_id"}`}</code>.
        </div>
        <div className="mt-8 space-y-8">
          {groups.map((group) => (
            <section key={group.name}>
              <h2 className="mb-3 text-xl font-semibold text-zinc-900">{group.name}</h2>
              <div className="space-y-2">
                {group.ops.map((op) => (
                  <OperationRow key={op.method + op.path} op={op} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  )
}

function OperationRow({ op }: { op: Operation }) {
  const [open, setOpen] = useState(op.path === '/events' && op.method === 'POST')
  const methodClass = op.method === 'POST' ? 'bg-emerald-600' : 'bg-sky-600'
  const rowClass = op.method === 'POST' ? 'border-emerald-200 bg-emerald-50' : 'border-sky-200 bg-sky-50'

  return (
    <div className={`overflow-hidden rounded-md border ${rowClass}`}>
      <button className="flex w-full items-center gap-3 px-3 py-2 text-left" onClick={() => setOpen((value) => !value)}>
        <span className={`rounded px-2 py-0.5 text-xs font-bold text-white ${methodClass}`}>{op.method}</span>
        <span className="font-mono text-sm">{op.path}</span>
        <span className="text-sm text-zinc-600">{op.summary}</span>
      </button>
      {open ? (
        <div className="space-y-3 border-t border-black/5 bg-white px-4 py-4 text-sm">
          <p className="text-zinc-600">{op.description}</p>
          {op.body ? (
            <div>
              <div className="mb-1 text-xs font-semibold uppercase text-zinc-500">Request body</div>
              <pre className="overflow-x-auto rounded bg-zinc-950 p-3 font-mono text-xs text-zinc-100">{op.body}</pre>
            </div>
          ) : null}
          <div>
            <div className="mb-1 text-xs font-semibold uppercase text-zinc-500">Response</div>
            <pre className="overflow-x-auto rounded bg-zinc-950 p-3 font-mono text-xs text-zinc-100">{op.response}</pre>
          </div>
        </div>
      ) : null}
    </div>
  )
}
