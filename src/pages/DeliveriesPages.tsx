import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CodeBadge, JsonBlock, StatusDot } from '../components/ui'
import { formatTime, relativeTime } from '../lib/format'
import { useProjectData, useStore } from '../store/StoreContext'

export function DeliveriesPage() {
  const { state } = useStore()
  const { deliveries, events, endpoints } = useProjectData()
  const navigate = useNavigate()
  const rows = [...deliveries].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Delivery attempts</h1>
        <p className="mt-1 text-sm text-zinc-400">Each endpoint delivery, with the latest response and attempt count.</p>
      </div>
      <div className="overflow-hidden rounded-2xl bg-[#111114] ring-1 ring-white/8">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Event</th>
              <th className="px-4 py-3">Endpoint</th>
              <th className="px-4 py-3">Last response</th>
              <th className="px-4 py-3">Attempts</th>
              <th className="px-4 py-3">Updated</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((delivery) => {
              const event = events.find((item) => item.id === delivery.eventId)
              const endpoint = endpoints.find((item) => item.id === delivery.endpointId)
              const lastAttempt = [...state.attempts]
                .filter((item) => item.deliveryId === delivery.id)
                .sort((a, b) => b.number - a.number)[0]
              return (
                <tr
                  key={delivery.id}
                  className="cursor-pointer border-t border-white/5 hover:bg-white/3"
                  onClick={() => navigate(`/dashboard/deliveries/${delivery.id}`)}
                >
                  <td className="px-4 py-3">
                    <StatusDot
                      tone={
                        delivery.status === 'succeeded' ? 'green' : delivery.status === 'dead' ? 'red' : 'amber'
                      }
                    >
                      {delivery.status}
                    </StatusDot>
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/dashboard/deliveries/${delivery.id}`} className="hover:text-[#c4b5fd]">
                      {event?.type}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-400">{endpoint?.url}</td>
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
                  <td className="px-4 py-3 text-zinc-500">
                    {relativeTime(lastAttempt?.createdAt ?? delivery.createdAt)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function DeliveryDetailPage() {
  const { id } = useParams()
  const { state } = useStore()
  const { project, deliveries, events, endpoints } = useProjectData()
  const delivery = deliveries.find((item) => item.id === id)
  const attempts = useMemo(
    () =>
      state.attempts
        .filter((item) => item.deliveryId === id)
        .sort((a, b) => b.number - a.number),
    [state.attempts, id],
  )
  const latestAttemptId = attempts[0]?.id ?? null
  const [openId, setOpenId] = useState<string | null>(latestAttemptId)
  const [trackedLatestId, setTrackedLatestId] = useState<string | null>(latestAttemptId)
  if (latestAttemptId !== trackedLatestId) {
    setTrackedLatestId(latestAttemptId)
    setOpenId(latestAttemptId)
  }

  if (!delivery) return <p className="text-zinc-400">Delivery not found.</p>

  const event = events.find((item) => item.id === delivery.eventId)
  const endpoint = endpoints.find((item) => item.id === delivery.endpointId)
  const nextIn = delivery.nextAttemptAt
    ? Math.max(0, Math.ceil((new Date(delivery.nextAttemptAt).getTime() - Date.now()) / 1000))
    : null

  return (
    <div className="space-y-5">
      <div>
        <Link to="/dashboard/deliveries" className="text-sm text-zinc-500 hover:text-white">
          Deliveries · event {event?.id.slice(0, 8)}
        </Link>
        <div className="mt-2 flex items-center gap-3">
          <h1 className="text-2xl font-semibold">{event?.type}</h1>
          <StatusDot tone={delivery.status === 'succeeded' ? 'green' : delivery.status === 'dead' ? 'red' : 'amber'}>
            {delivery.status}
          </StatusDot>
        </div>
        <p className="mt-1 font-mono text-xs text-zinc-500">→ {endpoint?.url}</p>
      </div>

      {delivery.status === 'retrying' || delivery.status === 'pending' ? (
        <div className="rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-100 ring-1 ring-amber-500/20">
          <div className="font-medium">Next attempt {nextIn !== null ? `in ${nextIn} seconds` : 'shortly'}</div>
          <div className="mt-1 text-amber-200/80">
            Attempt {delivery.attemptCount} of {delivery.maxAttempts} failed
            {delivery.lastStatus ? `: destination responded with HTTP ${delivery.lastStatus}` : ''}. Retries use
            exponential backoff with jitter.
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.5fr_0.7fr]">
        <div className="space-y-3">
          <h2 className="font-medium">Attempts ({attempts.length})</h2>
          {attempts.map((attempt) => {
            const open = openId === attempt.id
            return (
              <div key={attempt.id} className="overflow-hidden rounded-2xl bg-[#111114] ring-1 ring-white/8">
                <button
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm"
                  onClick={() => setOpenId(open ? null : attempt.id)}
                >
                  <span className="text-zinc-500">#{attempt.number}</span>
                  <StatusDot tone={attempt.outcome === 'Succeeded' ? 'green' : 'red'}>{attempt.outcome}</StatusDot>
                  {attempt.httpStatus ? (
                    <CodeBadge tone={attempt.httpStatus < 400 ? 'green' : 'red'}>{attempt.httpStatus}</CodeBadge>
                  ) : null}
                  <span className="text-zinc-500">{attempt.errorType ?? 'ok'}</span>
                  <span className="ml-auto text-zinc-500">{attempt.durationMs} ms</span>
                  <span className="text-zinc-500">{formatTime(attempt.createdAt, state.settings.timezone)}</span>
                </button>
                {open ? (
                  <div className="space-y-3 border-t border-white/5 p-4">
                    {attempt.errorMessage ? (
                      <div className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-200">{attempt.errorMessage}</div>
                    ) : null}
                    <div className="grid gap-3 md:grid-cols-2">
                      <JsonBlock label="Request headers" value={attempt.requestHeaders} />
                      <JsonBlock label="Response headers" value={attempt.responseHeaders} />
                    </div>
                    <JsonBlock label="Response body" value={attempt.responseBody} />
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
        <div className="rounded-2xl bg-[#111114] p-4 ring-1 ring-white/8">
          <h2 className="mb-3 font-medium">Delivery</h2>
          <dl className="space-y-3 text-sm">
            <Row label="Status" value={delivery.status} />
            <Row label="Attempts" value={`${delivery.attemptCount} of ${delivery.maxAttempts}`} />
            <Row label="Last status" value={delivery.lastStatus ? String(delivery.lastStatus) : '—'} />
            <Row label="Created" value={formatTime(delivery.createdAt, state.settings.timezone)} />
            <Row label="Completed" value={delivery.completedAt ? formatTime(delivery.completedAt, state.settings.timezone) : '—'} />
            <Row label="Endpoint" value={endpoint?.url ?? '—'} />
            <Row label="Project" value={project.name} />
            <Row label="Delivery ID" value={delivery.id} />
          </dl>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className="mt-0.5 break-all text-zinc-200">{value}</dd>
    </div>
  )
}
