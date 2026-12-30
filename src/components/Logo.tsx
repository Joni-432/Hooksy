import { Link } from 'react-router-dom'

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="flex items-center gap-2 text-sm font-semibold tracking-tight text-white">
      <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#17171c] ring-1 ring-white/10">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
          <path
            d="M8 5.5v7.2c0 2.6 1.7 4.3 4.2 4.3 1.9 0 3.4-1 4-2.5"
            stroke="#a78bfa"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="16.4" cy="8.2" r="1.7" fill="#a78bfa" />
        </svg>
      </span>
      Hooksy
    </Link>
  )
}
