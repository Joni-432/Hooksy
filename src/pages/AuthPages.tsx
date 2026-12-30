import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { Button, Field, inputClass } from '../components/ui'
import { DEMO_EMAIL, DEMO_PASSWORD } from '../data/seed'
import { useStore } from '../store/StoreContext'

export function LoginPage() {
  const { login, loginDemo } = useStore()
  const navigate = useNavigate()
  const [email, setEmail] = useState(DEMO_EMAIL)
  const [password, setPassword] = useState(DEMO_PASSWORD)
  const [error, setError] = useState<string | null>(null)

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const message = login(email, password)
    if (message) setError(message)
    else navigate('/dashboard')
  }

  return (
    <AuthShell title="Sign in to Hooksy" subtitle="Use the demo account or your registered email.">
      <form className="space-y-4" onSubmit={onSubmit}>
        <Field label="Email">
          <input className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" error={error}>
          <input className={inputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Button className="w-full" type="submit">
          Sign in
        </Button>
        <Button
          className="w-full"
          type="button"
          variant="ghost"
          onClick={() => {
            loginDemo()
            navigate('/dashboard')
          }}
        >
          Continue as Maya Chen
        </Button>
      </form>
      <p className="mt-4 text-sm text-zinc-400">
        No account? <Link to="/register" className="text-[#c4b5fd]">Create one</Link>
      </p>
    </AuthShell>
  )
}

export function RegisterPage() {
  const { register } = useStore()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const message = register(name, email, password)
    if (message) setError(message)
    else navigate('/dashboard')
  }

  return (
    <AuthShell title="Create your Hooksy account" subtitle="Sample auth only. Nothing leaves this browser.">
      <form className="space-y-4" onSubmit={onSubmit}>
        <Field label="Name">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required />
        </Field>
        <Field label="Email">
          <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Password" error={error}>
          <input className={inputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <Button className="w-full" type="submit">
          Create account
        </Button>
      </form>
      <p className="mt-4 text-sm text-zinc-400">
        Already registered? <Link to="/login" className="text-[#c4b5fd]">Sign in</Link>
      </p>
    </AuthShell>
  )
}

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center bg-[#09090b] px-4 text-white">
      <div className="w-full max-w-md rounded-2xl bg-[#111114] p-6 ring-1 ring-white/8">
        <Logo />
        <h1 className="mt-6 text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm text-zinc-400">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}
