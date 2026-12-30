import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, CodeBadge, StatusDot } from '../components/ui'
import { relativeTime } from '../lib/format'
import { useProjectData, useStore } from '../store/StoreContext'

export function DeadLettersPage() {
  const { replayOne, replayAll } = useStore()
  const { project, deliveries, events, endpoints } = useProjectData()
  const [confirm, setConfirm] = useState(false)
  const dead = deliveries.filter((item) => item.status === 'dead')

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Dead-letter queue</h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-400">
            Deliveries that ran out of retries or failed permanently. They are kept until you replay them, so nothing is
            lost.
          </p>
        </div>
        <Button onClick={() => setConfirm(true)} disabled={dead.length === 0}>
          Replay all
        </Button>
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
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {dead.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-zinc-500" colSpan={7}>
                  The queue is empty. Replayed deliveries leave this list once a new attempt is scheduled.
                </td>
              </tr>
            ) : (
              dead.map((delivery) => {
                const event = events.find((item) => item.id === delivery.eventId)
                const endpoint = endpoints.find((item) => item.id === delivery.endpointId)
                return (
                  <tr key={delivery.id} className="border-t border-white/5">
                    <td className="px-4 py-3">
                      <StatusDot tone="red">Dead letter</StatusDot>
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/dashboard/deliveries/${delivery.id}`}>{event?.type}</Link>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-400">{endpoint?.url}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <CodeBadge tone="red">{delivery.lastStatus}</CodeBadge>
                        <span className="text-zinc-500">destination responded with HTTP {delivery.lastStatus}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-400">
                      {delivery.attemptCount}/{delivery.maxAttempts}
                    </td>
                    <td className="px-4 py-3 text-zinc-500">{relativeTime(delivery.completedAt ?? delivery.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" onClick={() => replayOne(delivery.id)}>
                        Replay
                      </Button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {confirm ? (
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#141418] p-5 ring-1 ring-white/10">
            <h2 className="text-lg font-medium">Replay all dead letters in {project.name}?</h2>
            <p className="mt-2 text-sm text-zinc-400">Each parked delivery will be queued for another attempt.</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setConfirm(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  replayAll()
                  setConfirm(false)
                }}
              >
                Replay all
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
