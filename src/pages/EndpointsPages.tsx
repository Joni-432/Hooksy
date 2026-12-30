import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, Field, JsonBlock, StatusDot, inputClass } from '../components/ui'
import { formatTime, relativeTime } from '../lib/format'
import { BLOCKED_MESSAGE, destinationError } from '../lib/ssrf'
import { endpointHealth } from '../store/engine'
import { useProjectData, useStore } from '../store/StoreContext'

export function EndpointsPage() {
  const { state } = useStore()
  const { endpoints, deliveries } = useProjectData()
  const [open, setOpen] = useState(false)

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Webhook endpoints</h1>
          <p className="mt-1 text-sm text-zinc-400">Destinations that receive signed JSON for subscribed events.</p>
        </div>
        <Button onClick={() => setOpen(true)}>+ Add endpoint</Button>
      </div>
      <div className="overflow-hidden rounded-2xl bg-[#111114] ring-1 ring-white/8">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-3">Endpoint</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Events</th>
              <th className="px-4 py-3">Success 24h</th>
              <th className="px-4 py-3">Avg latency</th>
              <th className="px-4 py-3">Last attempt</th>
            </tr>
          </thead>
          <tbody>
            {endpoints.map((endpoint) => {
              const related = deliveries.filter((item) => item.endpointId === endpoint.id)
              const attempts = state.attempts.filter((attempt) => related.some((item) => item.id === attempt.deliveryId))
              const dayAgo = Date.now() - 24 * 3600_000
              const recent = attempts.filter((attempt) => new Date(attempt.createdAt).getTime() >= dayAgo)
              const success = recent.length
                ? Math.round((recent.filter((attempt) => attempt.outcome === 'Succeeded').length / recent.length) * 100)
                : 0
              const latency = recent.length
                ? Math.round(recent.reduce((sum, attempt) => sum + attempt.durationMs, 0) / recent.length)
                : 0
              const last = [...attempts].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))[0]
              const health = endpointHealth(state, endpoint.id)
              return (
                <tr key={endpoint.id} className="border-t border-white/5">
                  <td className="px-4 py-3">
                    <Link to={`/dashboard/endpoints/${endpoint.id}`} className="font-mono text-xs hover:text-[#c4b5fd]">
                      {endpoint.url}
                    </Link>
                    <div className="text-xs text-zinc-500">{endpoint.description}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusDot tone={health === 'Healthy' ? 'green' : health === 'Degraded' ? 'amber' : 'red'}>
                      {health}
                    </StatusDot>
                  </td>
                  <td className="px-4 py-3">{related.length}</td>
                  <td className="px-4 py-3">{success}%</td>
                  <td className="px-4 py-3">{latency} ms</td>
                  <td className="px-4 py-3 text-zinc-400">{last ? relativeTime(last.createdAt) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {open ? <AddEndpointModal onClose={() => setOpen(false)} /> : null}
    </div>
  )
}

function AddEndpointModal({ onClose }: { onClose: () => void }) {
  const { state, addEndpoint } = useStore()
  const { project } = useProjectData()
  const [projectId, setProjectId] = useState(project.id)
  const [url, setUrl] = useState('https://hooks.example.com/webhooks')
  const [description, setDescription] = useState('')
  const [eventTypes, setEventTypes] = useState('order.created, order.*, payment.failed')
  const [maxAttempts, setMaxAttempts] = useState(8)
  const [timeoutMs, setTimeoutMs] = useState(10000)
  const [enabled, setEnabled] = useState(true)
  const [error, setError] = useState<string | null>(null)

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const blocked = destinationError(url)
    if (blocked) {
      setError(blocked)
      return
    }
    const message = addEndpoint({
      projectId,
      url,
      description,
      eventTypes: eventTypes
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      maxAttempts,
      timeoutMs,
      enabled,
    })
    if (message) setError(message)
    else onClose()
  }

  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-black/60 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-lg rounded-2xl bg-[#141418] p-5 ring-1 ring-white/10">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-medium">Add webhook endpoint</h2>
            <p className="mt-1 text-sm text-zinc-400">Hooksy will POST signed JSON to this URL for every subscribed event.</p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-500 hover:text-white">
            ×
          </button>
        </div>
        <div className="space-y-3">
          <Field label="Project">
            <select className={inputClass} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              {state.projects.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Destination URL"
            hint="Must be publicly reachable. Private, loopback and cloud metadata addresses are blocked."
            error={error}
          >
            <input
              className={inputClass}
              value={url}
              onChange={(e) => {
                setUrl(e.target.value)
                const next = destinationError(e.target.value)
                setError(next === BLOCKED_MESSAGE ? next : null)
              }}
            />
          </Field>
          <Field label="Description">
            <input
              className={inputClass}
              placeholder="Order fulfilment service"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
          <Field
            label="Subscribed event types"
            hint="Comma separated. Leave empty to receive every event. Wildcards: order.* or *."
          >
            <input className={inputClass} value={eventTypes} onChange={(e) => setEventTypes(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Max attempts" hint="1-20, including the first try.">
              <input
                className={inputClass}
                type="number"
                min={1}
                max={20}
                value={maxAttempts}
                onChange={(e) => setMaxAttempts(Number(e.target.value))}
              />
            </Field>
            <Field label="Timeout (ms)" hint="1000-30000 ms per attempt.">
              <input
                className={inputClass}
                type="number"
                min={1000}
                max={30000}
                value={timeoutMs}
                onChange={(e) => setTimeoutMs(Number(e.target.value))}
              />
            </Field>
          </div>
          <label className="flex items-center justify-between rounded-lg bg-white/3 px-3 py-2 text-sm">
            <span>
              Enabled
              <span className="block text-xs text-zinc-500">Disabled endpoints receive no new deliveries.</span>
            </span>
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Create endpoint</Button>
        </div>
      </form>
    </div>
  )
}

export function EndpointDetailPage() {
  const { id } = useParams()
  const { state } = useStore()
  const { endpoints, deliveries, events } = useProjectData()
  const endpoint = endpoints.find((item) => item.id === id)
  if (!endpoint) return <p className="text-zinc-400">Endpoint not found.</p>
  const related = deliveries.filter((item) => item.endpointId === endpoint.id)

  return (
    <div className="space-y-5">
      <div>
        <Link to="/dashboard/endpoints" className="text-sm text-zinc-500 hover:text-white">
          Endpoints
        </Link>
        <h1 className="mt-2 font-mono text-xl">{endpoint.url}</h1>
        <p className="text-sm text-zinc-400">{endpoint.description}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="overflow-hidden rounded-2xl bg-[#111114] ring-1 ring-white/8">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Attempts</th>
                <th className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody>
              {related.map((delivery) => {
                const event = events.find((item) => item.id === delivery.eventId)
                return (
                  <tr key={delivery.id} className="border-t border-white/5">
                    <td className="px-4 py-3">
                      <Link to={`/dashboard/deliveries/${delivery.id}`}>{delivery.status}</Link>
                    </td>
                    <td className="px-4 py-3">{event?.type}</td>
                    <td className="px-4 py-3">
                      {delivery.attemptCount}/{delivery.maxAttempts}
                    </td>
                    <td className="px-4 py-3 text-zinc-500">{relativeTime(delivery.completedAt ?? delivery.createdAt)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#111114] p-4 text-sm ring-1 ring-white/8">
            <Row label="Max attempts" value={String(endpoint.maxAttempts)} />
            <Row label="Timeout" value={`${endpoint.timeoutMs} ms`} />
            <Row label="Created" value={formatTime(endpoint.createdAt, state.settings.timezone)} />
            <Row label="Endpoint ID" value={endpoint.id} />
          </div>
          <JsonBlock
            label="Signing secret"
            value={endpoint.signingSecret}
          />
        </div>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="mb-3">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="break-all">{value}</div>
    </div>
  )
}
