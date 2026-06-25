// Small date/time helpers for the chat UI.

const time = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
})
const fullDate = new Intl.DateTimeFormat(undefined, {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

export function formatTime(ts: number) {
  return time.format(ts)
}

export function sameDay(a: number, b: number) {
  const da = new Date(a)
  const db = new Date(b)
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  )
}

export function formatDateDivider(ts: number) {
  const now = new Date()
  const d = new Date(ts)
  const isToday = sameDay(ts, now.getTime())
  const isYesterday = sameDay(ts, now.getTime() - 86_400_000)
  if (isToday) return 'Today'
  if (isYesterday) return 'Yesterday'
  return fullDate.format(ts)
}

// "Today at 14:03" style stamp for the first message in a group.
export function formatStamp(ts: number) {
  return `${formatDateDivider(ts)} at ${formatTime(ts)}`
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(2)} MB`
}
