import { Link, NavLink, Outlet } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { Button } from '../components/ui'
import { useCurrentUser } from '../store/StoreContext'

export function MarketingLayout() {
  const user = useCurrentUser()
  return (
    <div className="min-h-screen bg-[#09090b] text-white">
      <header className="sticky top-0 z-20 border-b border-white/5 bg-[#09090b]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Logo />
          <nav className="hidden items-center gap-6 text-sm text-zinc-400 md:flex">
            <a href="/#features" className="hover:text-white">
              Features
            </a>
            <a href="/#how-it-works" className="hover:text-white">
              How it works
            </a>
            <NavLink to="/docs" className="hover:text-white">
              Docs
            </NavLink>
          </nav>
          <Link to={user ? '/dashboard' : '/login'}>
            <Button>Dashboard</Button>
          </Link>
        </div>
      </header>
      <Outlet />
      <footer className="border-t border-white/5 px-6 py-8 text-sm text-zinc-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <span>© 2026 Hooksy</span>
          <div className="flex gap-4">
            <Link to="/docs">API reference</Link>
            <Link to="/login">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
