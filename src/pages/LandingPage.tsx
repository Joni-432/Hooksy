import { Link } from 'react-router-dom'
import { Button, CopyButton } from '../components/ui'
import { useCurrentUser } from '../store/StoreContext'

const curl = `curl -X POST https://api.hooksy.dev/v1/events \\
  -H "Authorization: Bearer hk_..." \\
  -H "Idempotency-Key: ord_123" \\
  -H "Content-Type: application/json" \\
  -d '{
    "type": "order.created",
    "data": { "order_id": "ord_123", "amount": 49.99, "currency": "EUR" }
  }'`

const verify = `import crypto from "node:crypto";

export function verify(secret, header, rawBody) {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const age = Math.abs(Date.now() / 1000 - Number(parts.t));
  if (age > 300) return false;
  const expected = crypto.createHmac("sha256", secret)
    .update(\`\${parts.t}.\${rawBody}\`).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1));
}`

const features = [
  ['Signed payloads', 'Every request carries an HMAC-SHA256 signature over a timestamp and the raw body, so receivers can reject forged or replayed calls.'],
  ['Retries with backoff', 'Failed deliveries are retried with exponential backoff and jitter. Retry-After is honoured. Limits are set per endpoint.'],
  ['Dead-letter queue', 'Deliveries that exhaust their attempts are parked, never dropped. Inspect the failure, fix the receiver, replay in one click.'],
  ['Idempotent ingestion', 'Send an Idempotency-Key and retry freely. Duplicates return the original event instead of notifying your receivers twice.'],
  ['SSRF protection', 'Destinations are checked at registration and again at connect time. Private, loopback and cloud metadata addresses are never reached.'],
  ['Built-in observability', 'A per-attempt log with status codes, latency and response bodies, plus Prometheus metrics and a ready-made dashboard.'],
]

export function LandingPage() {
  const user = useCurrentUser()
  const dash = user ? '/dashboard' : '/login'

  return (
    <div>
      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-20 lg:grid-cols-2 lg:items-center">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs text-zinc-300 ring-1 ring-white/10">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Webhook delivery for product teams
          </div>
          <h1 className="text-5xl font-semibold tracking-tight">
            Webhooks that arrive.
            <br />
            Even when receivers don't.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-zinc-400">
            Hooksy takes events from your application and delivers them to every app that needs to know. It signs
            every request, retries with backoff, and keeps a full audit trail of each attempt. Nothing is lost when a
            receiver goes down.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={dash}>
              <Button>Open dashboard →</Button>
            </Link>
            <Link to="/docs">
              <Button variant="ghost">Read the API reference</Button>
            </Link>
          </div>
          <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 text-sm">
            <Stat value="HMAC-SHA256" label="signatures" />
            <Stat value="Up to 20" label="attempts per delivery" />
            <Stat value="0" label="events silently dropped" />
          </div>
        </div>
        <div className="rounded-2xl bg-[#111114] p-4 ring-1 ring-white/8">
          <div className="mb-3 text-xs text-zinc-500">delivery log (example)</div>
          <LogLine time="12:04:31.208" left="POST /api/v1/events" right="order.created · 202 Accepted" tone="zinc" />
          <LogLine time="12:04:31.214" left="→ fulfilment.acme.example" right="attempt 1 · 200 OK · 84 ms" tone="green" />
          <LogLine time="12:04:31.219" left="→ recover.acme.example" right="attempt 1 · 503 · retry in 9s" tone="amber" />
          <LogLine time="12:04:40.402" left="→ recover.acme.example" right="attempt 2 · 502 · retry in 21s" tone="amber" />
          <LogLine time="12:05:01.977" left="→ recover.acme.example" right="attempt 3 · 200 OK · 113 ms" tone="green" />
        </div>
      </section>

      <section id="how-it-works" className="border-t border-white/5 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-3xl font-semibold">How it works</h2>
          <p className="mt-3 max-w-2xl text-zinc-400">
            Ingestion and delivery are separate steps. A 202 Accepted means the event is durably stored in Hooksy and
            queued. Delivery then happens in the background and you can follow every attempt.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <Step n="01" title="Send an event" body="POST JSON to /v1/events with a project API key. Validation and persistence happen before we reply." />
            <Step n="02" title="We fan it out" body="Every enabled endpoint subscribed to the event type gets its own delivery, sent by background workers." />
            <Step n="03" title="Receivers verify" body="Each request is signed with the endpoint's secret. Failures are retried, and attempts that run out land in the dead-letter queue." />
          </div>
          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            <Snippet title="Send an event" label="BASH" code={curl} />
            <Snippet title="Verify it on the receiving side" label="JAVASCRIPT" code={verify} />
          </div>
        </div>
      </section>

      <section id="features" className="border-t border-white/5 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-3xl font-semibold">Reliability you don't have to build yourself</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map(([title, body]) => (
              <div key={title} className="rounded-2xl bg-[#111114] p-5 ring-1 ring-white/8">
                <h3 className="font-medium">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-zinc-400">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-white/5 py-16">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6">
          <div>
            <h2 className="text-2xl font-semibold">Your first event takes about two minutes to send.</h2>
            <p className="mt-2 text-zinc-400">Create a project, add an endpoint, generate an API key, send an event.</p>
          </div>
          <Link to={dash}>
            <Button>Get started →</Button>
          </Link>
        </div>
      </section>
    </div>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-medium">{value}</div>
      <div className="text-xs text-zinc-500">{label}</div>
    </div>
  )
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div className="rounded-2xl bg-[#111114] p-5 ring-1 ring-white/8">
      <div className="text-xs text-[#a78bfa]">{n}</div>
      <h3 className="mt-2 font-medium">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-zinc-400">{body}</p>
    </div>
  )
}

function Snippet({ title, label, code }: { title: string; label: string; code: string }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-[#111114] ring-1 ring-white/8">
      <div className="flex items-center justify-between border-b border-white/5 px-4 py-3 text-sm">
        <span>{title}</span>
        <CopyButton value={code} />
      </div>
      <div className="px-4 pt-3 text-[11px] uppercase tracking-wide text-zinc-500">{label}</div>
      <pre className="overflow-x-auto p-4 text-[12px] leading-5 text-zinc-300">{code}</pre>
    </div>
  )
}

function LogLine({
  time,
  left,
  right,
  tone,
}: {
  time: string
  left: string
  right: string
  tone: 'green' | 'amber' | 'zinc'
}) {
  const color = tone === 'green' ? 'text-emerald-300' : tone === 'amber' ? 'text-amber-300' : 'text-zinc-300'
  return (
    <div className="grid grid-cols-[88px_1fr] gap-3 border-t border-white/5 py-2 font-mono text-[12px]">
      <span className="text-zinc-500">{time}</span>
      <div>
        <div className="text-zinc-300">{left}</div>
        <div className={color}>{right}</div>
      </div>
    </div>
  )
}
