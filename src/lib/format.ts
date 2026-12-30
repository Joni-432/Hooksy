export function formatTime(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone,
  }).format(new Date(iso))
}

export function relativeTime(iso: string, now = Date.now()): string {
  const delta = Math.max(0, now - new Date(iso).getTime())
  const seconds = Math.round(delta / 1000)
  if (seconds < 5) return 'just now'
  if (seconds < 60) return `${seconds} seconds ago`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

export function hoursAgo(hours: number, minutes = 0): string {
  return new Date(Date.now() - hours * 3600_000 - minutes * 60_000).toISOString()
}

export function matchesEventType(subscribed: string[], eventType: string): boolean {
  if (subscribed.length === 0) return true
  return subscribed.some((pattern) => {
    if (pattern === '*') return true
    if (pattern.endsWith('.*')) return eventType.startsWith(pattern.slice(0, -1))
    return pattern === eventType
  })
}
