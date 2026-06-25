import { cn } from '#/lib/utils'

const PALETTE = [
  '#5865f2',
  '#3ba55d',
  '#faa81a',
  '#ed4245',
  '#eb459e',
  '#9b59b6',
  '#1abc9c',
  '#e67e22',
]

function colorFor(seed: string) {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0
  return PALETTE[Math.abs(h) % PALETTE.length]
}

export function Avatar({
  name,
  src,
  size = 40,
  className,
}: {
  name: string
  src?: string
  size?: number
  className?: string
}) {
  const initial = (name?.trim()?.[0] ?? '?').toUpperCase()
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-full font-medium text-white select-none',
        className,
      )}
      style={{
        width: size,
        height: size,
        background: src ? undefined : colorFor(name || '?'),
        fontSize: size * 0.4,
      }}
    >
      {src ? (
        <img src={src} alt={name} className="h-full w-full object-cover" />
      ) : (
        initial
      )}
    </div>
  )
}

export function StatusDot({
  status,
  className,
  ring = 'ring-sidebar',
}: {
  status: 'online' | 'idle' | 'dnd' | 'offline'
  className?: string
  ring?: string
}) {
  const color =
    status === 'online'
      ? 'bg-online'
      : status === 'idle'
        ? 'bg-idle'
        : status === 'dnd'
          ? 'bg-dnd'
          : 'bg-channel'
  return (
    <span
      className={cn(
        'block rounded-full ring-3',
        color,
        ring,
        className,
      )}
    />
  )
}
