import { useState, type FormEvent } from 'react'
import { Button, Field, inputClass } from '../components/ui'
import { formatTime } from '../lib/format'
import { useProjectData, useStore } from '../store/StoreContext'

export function ProjectsPage() {
  const { state, createProject, setProject } = useStore()
  const [name, setName] = useState('')

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    createProject(name.trim())
    setName('')
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Projects</h1>
        <p className="mt-1 text-sm text-zinc-400">Each project has its own endpoints, keys, and event log.</p>
      </div>
      <form onSubmit={onSubmit} className="flex max-w-lg gap-2">
        <input className={inputClass} placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit">Create project</Button>
      </form>
      <div className="overflow-hidden rounded-2xl bg-[#111114] ring-1 ring-white/8">
        {state.projects.map((project) => (
          <button
            key={project.id}
            className="flex w-full items-center justify-between border-t border-white/5 px-4 py-3 text-left first:border-t-0 hover:bg-white/3"
            onClick={() => setProject(project.id)}
          >
            <div>
              <div className="font-medium">{project.name}</div>
              <div className="text-xs text-zinc-500">{formatTime(project.createdAt, state.settings.timezone)}</div>
            </div>
            {state.currentProjectId === project.id ? <span className="text-xs text-[#c4b5fd]">Current</span> : null}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ApiKeysPage() {
  const { state, createApiKey, revokeApiKey } = useStore()
  const { apiKeys } = useProjectData()
  const [name, setName] = useState('Server')
  const [created, setCreated] = useState<string | null>(null)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">API keys</h1>
        <p className="mt-1 text-sm text-zinc-400">Project keys authenticate event ingestion. Secrets are shown once.</p>
      </div>
      <form
        className="flex max-w-lg gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          setCreated(createApiKey(name || 'Untitled'))
        }}
      >
        <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit">Create key</Button>
      </form>
      {created ? (
        <div className="rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100 ring-1 ring-emerald-500/20">
          Copy this secret now: <span className="font-mono">{created}</span>
        </div>
      ) : null}
      <div className="overflow-hidden rounded-2xl bg-[#111114] ring-1 ring-white/8">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Prefix</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {apiKeys.map((key) => (
              <tr key={key.id} className="border-t border-white/5">
                <td className="px-4 py-3">{key.name}</td>
                <td className="px-4 py-3 font-mono text-xs">{key.prefix}…</td>
                <td className="px-4 py-3 text-zinc-400">{formatTime(key.createdAt, state.settings.timezone)}</td>
                <td className="px-4 py-3">{key.revokedAt ? 'Revoked' : 'Active'}</td>
                <td className="px-4 py-3 text-right">
                  {!key.revokedAt ? (
                    <Button variant="danger" onClick={() => revokeApiKey(key.id)}>
                      Revoke
                    </Button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function SettingsPage() {
  const { state, saveSettings, resetDemo } = useStore()
  const [form, setForm] = useState(state.settings)

  return (
    <div className="max-w-xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="mt-1 text-sm text-zinc-400">Profile and demo controls for this browser.</p>
      </div>
      <form
        className="space-y-4 rounded-2xl bg-[#111114] p-5 ring-1 ring-white/8"
        onSubmit={(event) => {
          event.preventDefault()
          saveSettings(form)
        }}
      >
        <Field label="Display name">
          <input className={inputClass} value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
        </Field>
        <Field label="Email">
          <input className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Timezone">
          <input className={inputClass} value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.notifyFailures}
            onChange={(e) => setForm({ ...form, notifyFailures: e.target.checked })}
          />
          Email me when a delivery is dead-lettered
        </label>
        <div className="flex gap-2">
          <Button type="submit">Save settings</Button>
          <Button type="button" variant="ghost" onClick={resetDemo}>
            Restore sample data
          </Button>
        </div>
      </form>
    </div>
  )
}
