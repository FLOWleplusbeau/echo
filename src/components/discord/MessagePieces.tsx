import { FileText, SmilePlus } from 'lucide-react'
import { cn } from '#/lib/utils'
import { formatBytes } from '#/lib/format'

export function DateDivider({ label }: { label: string }) {
  return (
    <div className="my-4 flex items-center gap-2 px-4">
      <div className="h-px flex-1 bg-divider" />
      <span className="text-xs font-semibold text-muted">{label}</span>
      <div className="h-px flex-1 bg-divider" />
    </div>
  )
}

export function TypingIndicator({ names }: { names: Array<string> }) {
  if (names.length === 0) return <div className="h-6" />
  const text =
    names.length === 1
      ? `${names[0]} is typing`
      : names.length === 2
        ? `${names[0]} and ${names[1]} are typing`
        : `${names.length} people are typing`
  return (
    <div className="flex h-6 items-center gap-2 px-4 text-sm text-normal">
      <span className="flex gap-0.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </span>
      <span>
        <span className="font-semibold">{text}</span>…
      </span>
    </div>
  )
}

export function AttachmentCard({
  attachment,
}: {
  attachment: {
    name: string
    contentType: string
    size: number
    url: string | null
  }
}) {
  const isImage = attachment.contentType.startsWith('image/') && attachment.url
  if (isImage) {
    return (
      <a href={attachment.url!} target="_blank" rel="noreferrer" className="block">
        <img
          src={attachment.url!}
          alt={attachment.name}
          className="mt-1 max-h-80 max-w-md rounded-lg border border-divider"
        />
      </a>
    )
  }
  return (
    <a
      href={attachment.url ?? '#'}
      target="_blank"
      rel="noreferrer"
      className="mt-1 flex max-w-sm items-center gap-3 rounded-lg border border-divider bg-sidebar p-3 hover:border-blurple"
    >
      <FileText size={32} className="text-blurple" />
      <div className="min-w-0">
        <div className="truncate font-medium text-link">{attachment.name}</div>
        <div className="text-xs text-muted">{formatBytes(attachment.size)}</div>
      </div>
    </a>
  )
}

export function ReactionBar({
  reactions,
  onToggle,
}: {
  reactions: Array<{ emoji: string; count: number; mine: boolean }>
  onToggle: (emoji: string) => void
}) {
  if (reactions.length === 0) return null
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {reactions.map((r) => (
        <button
          key={r.emoji}
          onClick={() => onToggle(r.emoji)}
          className={cn(
            'flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-sm',
            r.mine
              ? 'border-blurple bg-blurple/20'
              : 'border-transparent bg-[#2b2d31] hover:border-divider',
          )}
        >
          <span>{r.emoji}</span>
          <span className="text-xs font-semibold text-normal">{r.count}</span>
        </button>
      ))}
    </div>
  )
}

export function QuickReactions({
  onPick,
}: {
  onPick: (emoji: string) => void
}) {
  const common = ['👍', '😂', '❤️', '🔥', '🎉', '😮']
  return (
    <div className="absolute -top-4 right-2 hidden items-center gap-0.5 rounded-md border border-divider bg-elevated px-1 py-0.5 shadow-lg group-hover:flex">
      {common.map((e) => (
        <button
          key={e}
          onClick={() => onPick(e)}
          className="rounded p-1 text-base hover:bg-hover"
        >
          {e}
        </button>
      ))}
      <span className="rounded p-1 text-muted">
        <SmilePlus size={16} />
      </span>
    </div>
  )
}
