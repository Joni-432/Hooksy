import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'

export function Button({
  children,
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' | 'light' }) {
  const styles = {
    primary: 'bg-[#8b7cf7] text-white hover:bg-[#7c6cf0]',
    ghost: 'bg-transparent text-zinc-200 ring-1 ring-white/10 hover:bg-white/5',
    danger: 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30 hover:bg-rose-500/25',
    light: 'bg-white text-zinc-900 hover:bg-zinc-100',
  }[variant]
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:opacity-50 ${styles} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function StatusDot({
  tone,
  children,
}: {
  tone: 'green' | 'amber' | 'red' | 'purple' | 'zinc'
  children: ReactNode
}) {
  const color = {
    green: 'bg-emerald-400 text-emerald-300',
    amber: 'bg-amber-400 text-amber-300',
    red: 'bg-rose-400 text-rose-300',
    purple: 'bg-violet-400 text-violet-300',
    zinc: 'bg-zinc-400 text-zinc-300',
  }[tone]
  const [dot, text] = color.split(' ')
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {children}
    </span>
  )
}

export function CodeBadge({ children, tone = 'zinc' }: { children: ReactNode; tone?: 'green' | 'red' | 'zinc' }) {
  const styles = {
    green: 'bg-emerald-500/15 text-emerald-300',
    red: 'bg-rose-500/15 text-rose-300',
    zinc: 'bg-white/5 text-zinc-300',
  }[tone]
  return <span className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${styles}`}>{children}</span>
}

export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="text-xs text-zinc-400 hover:text-white"
      onClick={async () => {
        await navigator.clipboard.writeText(value)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1200)
      }}
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

export function JsonBlock({ value, label }: { value: unknown; label?: string }) {
  const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2)
  return (
    <div className="overflow-hidden rounded-xl bg-[#0c0c10] ring-1 ring-white/8">
      <div className="flex items-center justify-between border-b border-white/5 px-3 py-2 text-[11px] uppercase tracking-wide text-zinc-500">
        <span>{label ?? 'JSON'}</span>
        <CopyButton value={text} />
      </div>
      <pre className="overflow-x-auto p-3 text-[12px] leading-5 text-zinc-200">{text}</pre>
    </div>
  )
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string | null
  children: ReactNode
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm text-zinc-200">{label}</span>
      {children}
      {error ? <span className="block text-xs text-rose-400">{error}</span> : null}
      {hint && !error ? <span className="block text-xs text-zinc-500">{hint}</span> : null}
    </label>
  )
}

export const inputClass =
  'w-full rounded-lg border border-white/10 bg-[#0c0c10] px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-[#8b7cf7]'
