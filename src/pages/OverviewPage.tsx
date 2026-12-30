import { Link } from 'react-router-dom'
import { CodeBadge } from '../components/ui'
import { relativeTime } from '../lib/format'
import { useProjectData, useStore } from '../store/StoreContext'

export function OverviewPage() {
  const { state } = useStore()
  const { project, events, deliveries } = useProjectData()
  const dayAgo = Date.now() - 24 * 3600_000
  const events24h = events.filter((event) => new Date(event.receivedAt).getTime() >= dayAgo)
  const attempts = state.attempts.filter((attempt) =>
    deliveries.some((delivery) => delivery.id === attempt.deliveryId),
  )
  const attempts24h = attempts.filter((attempt) => new Date(attempt.createdAt).getTime() >= dayAgo)
  const succeeded = attempts24h.filter((attempt) => attempt.outcome === 'Succeeded').length
  const successRate = attempts24h.length ? ((succeeded / attempts24h.length) * 100).toFixed(1) : '0.0'
  const avgLatency = attempts24h.length
    ? Math.round(attempts24h.reduce((sum, attempt) => sum + attempt.durationMs, 0) / attempts24h.length)
    : 0
  const dead = deliveries.filter((item) => item.status === 'dead')
  const failures = attempts
    .filter((attempt) => attempt.outcome === 'Failed')
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .slice(0, 6)

  const hours = Array.from({ length: 24 }, (_, hour) => {
    const bucket = attempts24h.filter((attempt) => new Date(attempt.createdAt).getHours() === hour)
    return {
      hour,
      ok: bucket.filter((attempt) => attempt.outcome === 'Succeeded').length,
      fail: bucket.filter((attempt) => attempt.outcome === 'Failed').length,
    }
  })
  const maxBar = Math.max(1, ...hours.map((item) => item.ok + item.fail))

  const weekAgo = Date.now() - 7 * 24 * 3600_000
  const typeCounts = Object.entries(
    events
      .filter((event) => new Date(event.receivedAt).getTime() >= weekAgo)
      .reduce<Record<string, number>>((acc, event) => {
        acc[event.type] = (acc[event.type] ?? 0) + 1
        return acc
      }, {}),
  ).sort((a, b) => b[1] - a[1])
  const maxType = Math.max(1, ...typeCounts.map((item) => item[1]))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Overview</h1>
        <p className="mt-1 text-sm text-zinc-400">Delivery health for {project.name} over the last 24 hours.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Events (24h)" value={String(events24h.length)} hint={`${events.length} all time`} />
        <Stat label="Delivery success rate" value={`${successRate}%`} hint={`${succeeded} of ${attempts24h.length} attempts`} />
        <Stat label="Avg latency" value={`${avgLatency} ms`} hint="across attempts in the last day" />
        <Stat label="Dead letters" value={String(dead.length)} hint={`${dead.length} in queue`} danger={dead.length > 0} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_0.8fr]">
        <div className="rounded-2xl bg-[#111114] p-5 ring-1 ring-white/8">
          <h2 className="font-medium">Delivery attempts per hour</h2>
          <div className="mt-3 flex gap-4 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sky-400" /> Succeeded attempts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-400" /> Failed attempts
            </span>
          </div>
          <div className="mt-6 flex h-48 items-end gap-1">
            {hours.map((item) => (
              <div key={item.hour} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-40 w-full flex-col justify-end">
                  <div className="w-full bg-rose-400/90" style={{ height: `${(item.fail / maxBar) * 100}%` }} />
                  <div className="w-full bg-sky-400/90" style={{ height: `${(item.ok / maxBar) * 100}%` }} />
                </div>
                {item.hour % 3 === 0 ? <span className="text-[10px] text-zinc-500">{String(item.hour).padStart(2, '0')}:00</span> : <span className="h-3" />}
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl bg-[#111114] p-5 ring-1 ring-white/8">
          <h2 className="font-medium">Top event types (7d)</h2>
          <div className="mt-4 space-y-3">
            {typeCounts.map(([type, count]) => (
              <div key={type}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{type}</span>
                  <span className="text-zinc-500">{count}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/5">
                  <div className="h-1.5 rounded-full bg-[#8b7cf7]" style={{ width: `${(count / maxType) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="rounded-2xl bg-[#111114] ring-1 ring-white/8">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="font-medium">Recent failures</h2>
          <Link to="/dashboard/deliveries" className="text-sm text-zinc-400 hover:text-white">
            View all →
          </Link>
        </div>
        <div>
          {failures.map((attempt) => {
            const delivery = deliveries.find((item) => item.id === attempt.deliveryId)
            const event = events.find((item) => item.id === delivery?.eventId)
            return (
              <Link
                key={attempt.id}
                to={`/dashboard/deliveries/${attempt.deliveryId}`}
                className="flex items-center gap-3 border-t border-white/5 px-5 py-3 text-sm hover:bg-white/3"
              >
                <CodeBadge tone="red">{attempt.httpStatus}</CodeBadge>
                <span className="w-36 text-zinc-300">{event?.type}</span>
                <span className="flex-1 text-zinc-400">{attempt.errorMessage}</span>
                <span className="text-zinc-500">{relativeTime(attempt.createdAt)}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, hint, danger }: { label: string; value: string; hint: string; danger?: boolean }) {
  return (
    <div className="rounded-2xl bg-[#111114] p-4 ring-1 ring-white/8">
      <div className="text-sm text-zinc-400">{label}</div>
      <div className={`mt-2 text-3xl font-semibold ${danger ? 'text-rose-400' : ''}`}>{value}</div>
      <div className="mt-1 text-xs text-zinc-500">{hint}</div>
    </div>
  )
}
