/**
 * Format numbers with compact notation (e.g. 1,284,321 -> 1.28M, 14,200 -> 14.2K)
 */
export function formatCompactNumber(num: number): string {
  if (num === undefined || num === null) return '0'
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(num)
}

/**
 * Format standard integers with commas (e.g. 1,284,321)
 */
export function formatNumber(num: number): string {
  if (num === undefined || num === null) return '0'
  return new Intl.NumberFormat('en-US').format(num)
}

/**
 * Format latency values with unit (e.g. 42ms, 1.24s)
 */
export function formatLatency(ms: number): string {
  if (ms === undefined || ms === null) return '0ms'
  if (ms < 1) return `${(ms * 1000).toFixed(0)}µs`
  if (ms < 1000) return `${ms.toFixed(0)}ms`
  return `${(ms / 1000).toFixed(2)}s`
}

/**
 * Format percentage values with symbol (e.g. 99.92%, 0.08%)
 */
export function formatPercent(percent: number, fractionDigits = 2): string {
  if (percent === undefined || percent === null) return '0.00%'
  return `${percent.toFixed(fractionDigits)}%`
}

/**
 * Format timestamps into human-readable date & time strings
 */
export function formatDateTime(dateInput: string | Date | number): string {
  const date = new Date(dateInput)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date)
}

/**
 * Format timestamp into time-only string (HH:mm:ss)
 */
export function formatTimeOnly(dateInput: string | Date | number): string {
  const date = new Date(dateInput)
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date)
}

/**
 * Format relative time (e.g. "2 mins ago", "just now")
 */
export function formatRelativeTime(dateInput: string | Date | number): string {
  const date = new Date(dateInput).getTime()
  const now = Date.now()
  const diffInSeconds = Math.floor((now - date) / 1000)

  if (diffInSeconds < 5) return 'just now'
  if (diffInSeconds < 60) return `${diffInSeconds}s ago`
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  return `${Math.floor(diffInSeconds / 86400)}d ago`
}

/**
 * Mask API keys securely (e.g. sk_live_abc123456789 -> sk_live_••••••••••6789)
 */
export function maskApiKey(key: string): string {
  if (!key) return '••••••••'
  if (key.length <= 10) return '••••••••' + key.slice(-4)
  const prefix = key.startsWith('ag_live_')
    ? 'ag_live_'
    : key.startsWith('ag_test_')
    ? 'ag_test_'
    : key.startsWith('sk_live_')
    ? 'sk_live_'
    : key.slice(0, 8)
  const lastFour = key.slice(-4)
  return `${prefix}••••••••••${lastFour}`
}

/**
 * Format byte sizes (e.g. 1024 -> 1 KB, 1048576 -> 1 MB)
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}
