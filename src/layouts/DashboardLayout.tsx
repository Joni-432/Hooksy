import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import {
  Activity,
  BookOpen,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Radio,
  Settings,
  Skull,
  Webhook,
} from 'lucide-react'
import { Logo } from '../components/Logo'
import { useCurrentUser, useProjectData, useStore } from '../store/StoreContext'

const mainNav = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/events', label: 'Events', icon: Activity },
  { to: '/dashboard/deliveries', label: 'Delivery attempts', icon: Radio },
  { to: '/dashboard/dead-letters', label: 'Dead letters', icon: Skull },
]

const configNav = [
  { to: '/dashboard/projects', label: 'Projects', icon: FolderKanban },
  { to: '/dashboard/endpoints', label: 'Endpoints', icon: Webhook },
  { to: '/dashboard/api-keys', label: 'API keys', icon: KeyRound },
]

export function DashboardLayout() {
  const { state, setProject, logout, toast } = useStore()
  const user = useCurrentUser()
  const { project, deliveries } = useProjectData()
  const navigate = useNavigate()
  const deadCount = deliveries.filter((item) => item.status === 'dead').length

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="flex min-h-screen bg-[#09090b] text-white">
      <aside className="flex w-60 shrink-0 flex-col border-r border-white/5 bg-[#0c0c10] px-3 py-4">
        <div className="px-2 pb-4">
          <Logo to="/dashboard" />
        </div>
        <label className="mb-4 px-2 text-[11px] uppercase tracking-wide text-zinc-500">
          Project
          <select
            className="mt-1 w-full rounded-lg border border-white/10 bg-[#141418] px-2 py-2 text-sm text-white"
            value={project.id}
            onChange={(event) => setProject(event.target.value)}
          >
            {state.projects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <NavGroup title="Monitor" items={mainNav} deadCount={deadCount} />
        <NavGroup title="Configure" items={configNav} />
        <div className="mt-auto space-y-1 border-t border-white/5 pt-3">
          <SideLink to="/docs" icon={BookOpen} label="API reference" />
          <SideLink to="/dashboard/settings" icon={Settings} label="Settings" />
          <div className="mt-3 flex items-center gap-2 rounded-lg px-2 py-2">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-[#8b7cf7]/20 text-xs font-semibold text-[#c4b5fd]">
              {state.settings.displayName.slice(0, 1)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm">{state.settings.displayName}</div>
              <div className="truncate text-[11px] text-zinc-500">{state.settings.email}</div>
            </div>
            <button
              className="text-zinc-500 hover:text-white"
              onClick={() => {
                logout()
                navigate('/')
              }}
              aria-label="Log out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 overflow-auto p-8">
        <Outlet />
      </main>
      {toast ? (
        <div className="fixed bottom-5 right-5 rounded-lg bg-[#17171c] px-4 py-2 text-sm text-white ring-1 ring-white/10">
          {toast}
        </div>
      ) : null}
    </div>
  )
}

function NavGroup({
  title,
  items,
  deadCount,
}: {
  title: string
  items: typeof mainNav
  deadCount?: number
}) {
  return (
    <div className="mb-5">
      <div className="px-2 pb-2 text-[11px] uppercase tracking-wide text-zinc-500">{title}</div>
      <div className="space-y-1">
        {items.map((item) => (
          <SideLink
            key={item.to}
            to={item.to}
            icon={item.icon}
            label={item.label}
            end={item.end}
            badge={item.label === 'Dead letters' ? deadCount : undefined}
          />
        ))}
      </div>
    </div>
  )
}

function SideLink({
  to,
  icon: Icon,
  label,
  end,
  badge,
}: {
  to: string
  icon: typeof LayoutDashboard
  label: string
  end?: boolean
  badge?: number
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center gap-2 rounded-lg px-2 py-2 text-sm ${
          isActive ? 'bg-white/8 text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-white'
        }`
      }
    >
      <Icon className="h-4 w-4" />
      <span className="flex-1">{label}</span>
      {badge ? (
        <span className="rounded-full bg-rose-500/20 px-1.5 text-[11px] text-rose-300">{badge}</span>
      ) : null}
    </NavLink>
  )
}
