import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button, CodeBadge, JsonBlock, StatusDot, inputClass } from '../components/ui'
import { formatTime, relativeTime } from '../lib/format'
import { eventStatus } from '../store/engine'
import { useProjectData, useStore } from '../store/StoreContext'
import type { EventRecord } from '../types'

export function EventsPage() {
  const { id } = useParams()
  return <EventsWorkspace selectedId={id} />
}

export function EventDetailPage() {
  const { id } = useParams()
  return <EventsWorkspace selectedId={id} />
}

function EventsWorkspace({ selectedId }: { selectedId?: string }) {
  const { state, sendSampleEvent, sendDuplicateEvent, setToast } = useStore()
  const { events } = useProjectData()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return events.filter((event) => {
      if (!q) return true
      return (
        event.type.toLowerCase().includes(q) ||
        event.id.toLowerCase().includes(q) ||
        event.idempotencyKey.toLowerCase().includes(q)
      )
    })
  }, [events, query])

  const selected = events.find((event) => event.id === selectedId) ?? rows[0] ?? events[0]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Events</h1>
          <p className="mt-1 text-sm text-zinc-400">Search the log, then inspect status, routed endpoints, and payload.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            onClick={() => {
              const result = sendDuplicateEvent()
              setToast(
                result.duplicate
                  ? 'Already accepted (idempotent replay). No second event was created.'
                  : 'Event accepted.',
              )
              navigate(`/dashboard/events/${result.eventId}`)
            }}
          >
            Send duplicate
          </Button>
          <Button
            onClick={() => {
              const result = sendSampleEvent()
              navigate(`/dashboard/events/${result.eventId}`)
            }}
          >
            Send sample event
          </Button>
        </div>
      </div>
      <input
        className={inputClass}
        placeholder="Search by event type, ID, or idempotency key"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(18rem,0.85fr)_minmax(0,1.15fr)]">
        <div className="min-w-0 overflow-hidden rounded-2xl bg-[#111114] ring-1 ring-white/8">
          <div className="grid grid-cols-[1fr_auto] gap-2 border-b border-white/5 px-4 py-2 text-[11px] uppercase tracking-wide text-zinc-500">
            <span>Event / ID</span>
            <span>Status · Deliveries · Received</span>
          </div>
          <div>
            {rows.map((event) => {
              const info = eventStatus(state, event.id)
              const active = selected?.id === event.id
              const status = info.status === 'Pending' ? 'Failed' : info.status
              return (
                <button
                  key={event.id}
                  type="button"
                  className={`flex w-full items-start justify-between gap-3 border-t border-white/5 px-4 py-3 text-left first:border-t-0 hover:bg-white/3 ${active ? 'bg-white/6' : ''}`}
                  onClick={() => navigate(`/dashboard/events/${event.id}`)}
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{event.type}</div>
                    <div className="truncate font-mono text-xs text-zinc-500">{event.id}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <StatusDot tone={status === 'Delivered' ? 'green' : 'red'}>{status}</StatusDot>
                    <div className="mt-1 text-xs text-zinc-400">
                      {info.delivered}/{info.total} · {relativeTime(event.receivedAt)}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
        {selected ? <EventDetailPanel event={selected} /> : <p className="text-zinc-500">No events match that search.</p>}
      </div>
    </div>
  )
}

function EventDetailPanel({ event }: { event: EventRecord }) {
  const { state } = useStore()
  const { project, endpoints, deliveries } = useProjectData()
  const info = eventStatus(state, event.id)
  const related = deliveries.filter((item) => item.eventId === event.id)
  const listStatus = info.status === 'Pending' ? 'Failed' : info.status

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-semibold">{event.type}</h2>
        <StatusDot tone={listStatus === 'Delivered' ? 'green' : 'red'}>{listStatus}</StatusDot>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-[#111114] ring-1 ring-white/8">
        <div className="px-4 py-3 font-medium">Routed endpoints</div>
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Endpoint</th>
              <th className="px-4 py-2">Last response</th>
              <th className="px-4 py-2">Attempts</th>
            </tr>
          </thead>
          <tbody>
            {related.map((delivery) => {
              const endpoint = endpoints.find((item) => item.id === delivery.endpointId)
              return (
                <tr key={delivery.id} className="border-t border-white/5">
                  <td className="px-4 py-3">
                    <StatusDot
                      tone={
                        delivery.status === 'succeeded' ? 'green' : delivery.status === 'dead' ? 'red' : 'amber'
                      }
                    >
                      {delivery.status}
                    </StatusDot>
                  </td>
                  <td className="max-w-[14rem] truncate px-4 py-3">
                    <Link to={`/dashboard/deliveries/${delivery.id}`} className="font-mono text-xs hover:text-[#c4b5fd]">
                      {endpoint?.url}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {delivery.lastStatus ? (
                      <CodeBadge tone={delivery.lastStatus < 400 ? 'green' : 'red'}>{delivery.lastStatus}</CodeBadge>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    {delivery.attemptCount}/{delivery.maxAttempts}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <JsonBlock label="JSON payload" value={event.payload} />
      <div className="rounded-2xl bg-[#111114] p-4 ring-1 ring-white/8">
        <h3 className="mb-3 font-medium">Details</h3>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <Detail label="Event ID" value={event.id} />
          <Detail label="Project" value={project.name} />
          <Detail label="Received" value={formatTime(event.receivedAt, state.settings.timezone)} />
          <Detail label="Source" value={event.source} />
          <Detail label="Idempotency key" value={event.idempotencyKey} />
        </dl>
      </div>
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className="mt-0.5 break-all font-mono text-xs text-zinc-200">{value}</dd>
    </div>
  )
}
