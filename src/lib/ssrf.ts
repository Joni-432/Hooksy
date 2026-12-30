const BLOCKED_MESSAGE =
  'This destination is not allowed: private, loopback, link-local or reserved address.'

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.')
  if (parts.length !== 4) return null
  const nums = parts.map((part) => Number(part))
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null
  return ((nums[0] << 24) >>> 0) + (nums[1] << 16) + (nums[2] << 8) + nums[3]
}

function inCidr(ip: number, base: string, bits: number): boolean {
  const baseInt = ipv4ToInt(base)
  if (baseInt === null) return false
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0
  return (ip & mask) === (baseInt & mask)
}

function isBlockedIpv4(ip: string): boolean {
  const value = ipv4ToInt(ip)
  if (value === null) return false
  return (
    inCidr(value, '0.0.0.0', 8) ||
    inCidr(value, '10.0.0.0', 8) ||
    inCidr(value, '100.64.0.0', 10) ||
    inCidr(value, '127.0.0.0', 8) ||
    inCidr(value, '169.254.0.0', 16) ||
    inCidr(value, '172.16.0.0', 12) ||
    inCidr(value, '192.0.0.0', 24) ||
    inCidr(value, '192.0.2.0', 24) ||
    inCidr(value, '192.168.0.0', 16) ||
    inCidr(value, '198.18.0.0', 15) ||
    inCidr(value, '198.51.100.0', 24) ||
    inCidr(value, '203.0.113.0', 24) ||
    inCidr(value, '224.0.0.0', 4) ||
    inCidr(value, '240.0.0.0', 4)
  )
}

function isBlockedIpv6(host: string): boolean {
  const normalized = host.toLowerCase()
  if (normalized === '::1' || normalized === '::') return true
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true
  if (normalized.startsWith('fe80:')) return true
  if (normalized.startsWith('ff')) return true
  return false
}

export function destinationError(rawUrl: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    return 'Enter a valid http or https URL.'
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return 'Enter a valid http or https URL.'
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase()
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === 'metadata.google.internal'
  ) {
    return BLOCKED_MESSAGE
  }

  if (host.includes(':') && isBlockedIpv6(host)) return BLOCKED_MESSAGE
  if (isBlockedIpv4(host)) return BLOCKED_MESSAGE
  return null
}

export { BLOCKED_MESSAGE }
