export function uid(prefix = ''): string {
  const id = crypto.randomUUID()
  return prefix ? `${prefix}_${id.slice(0, 8)}` : id
}

export function shortId(id: string): string {
  return id.replace(/-/g, '').slice(0, 8)
}
