import { Fragment, useEffect, useRef } from 'react'
import { Avatar } from './Avatar'
import {
  AttachmentCard,
  DateDivider,
  QuickReactions,
  ReactionBar,
} from './MessagePieces'
import { formatStamp, formatTime, sameDay } from '#/lib/format'

export type ChatMessage = {
  _id: string
  authorId: string
  authorName: string
  authorAvatar?: string
  content: string
  createdAt: number
  editedAt?: number
  attachments: Array<{
    name: string
    contentType: string
    size: number
    url: string | null
  }>
  reactions: Array<{ emoji: string; count: number; mine: boolean }>
}

const GROUP_WINDOW_MS = 5 * 60 * 1000

export function MessageList({
  messages,
  onToggleReaction,
  emptyTitle,
  emptySubtitle,
}: {
  messages: Array<ChatMessage>
  onToggleReaction: (messageId: string, emoji: string) => void
  emptyTitle: string
  emptySubtitle: string
}) {
  const bottomRef = useRef<HTMLDivElement>(null)
  // Stick to the bottom as new messages arrive.
  useEffect(() => {
    bottomRef.current?.scrollIntoView()
  }, [messages.length])

  return (
    <div className="flex-1 overflow-y-auto scroll-thin">
      <div className="flex min-h-full flex-col justify-end pb-4">
        <div className="px-4 pt-6 pb-2">
          <h2 className="text-3xl font-bold text-strong">{emptyTitle}</h2>
          <p className="text-muted">{emptySubtitle}</p>
        </div>
        {messages.map((m, i) => {
          const prev = messages[i - 1]
          const newDay = !prev || !sameDay(prev.createdAt, m.createdAt)
          const grouped =
            prev &&
            !newDay &&
            prev.authorId === m.authorId &&
            m.createdAt - prev.createdAt < GROUP_WINDOW_MS
          return (
            <Fragment key={m._id}>
              {newDay && <DateDivider label={formatStamp(m.createdAt).split(' at ')[0]} />}
              <MessageRow
                m={m}
                grouped={!!grouped}
                onToggleReaction={onToggleReaction}
              />
            </Fragment>
          )
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}

function MessageRow({
  m,
  grouped,
  onToggleReaction,
}: {
  m: ChatMessage
  grouped: boolean
  onToggleReaction: (messageId: string, emoji: string) => void
}) {
  return (
    <div
      className={cnRow(grouped)}
    >
      <QuickReactions onPick={(e) => onToggleReaction(m._id, e)} />
      <div className="w-10 shrink-0">
        {!grouped && <Avatar name={m.authorName} src={m.authorAvatar} size={40} />}
        {grouped && (
          <span className="hidden w-10 pt-0.5 text-right text-[10px] leading-5 text-muted group-hover:block">
            {formatTime(m.createdAt)}
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        {!grouped && (
          <div className="flex items-baseline gap-2">
            <span className="font-medium text-strong hover:underline">
              {m.authorName}
            </span>
            <span className="text-xs text-muted">{formatStamp(m.createdAt)}</span>
          </div>
        )}
        {m.content && (
          <div className="break-words whitespace-pre-wrap text-normal">
            {m.content}
            {m.editedAt && (
              <span className="ml-1 text-[10px] text-muted">(edited)</span>
            )}
          </div>
        )}
        {m.attachments.map((a, idx) => (
          <AttachmentCard key={idx} attachment={a} />
        ))}
        <ReactionBar
          reactions={m.reactions}
          onToggle={(e) => onToggleReaction(m._id, e)}
        />
      </div>
    </div>
  )
}

function cnRow(grouped: boolean) {
  return [
    'group relative flex gap-4 px-4 hover:bg-[#2e3035]',
    grouped ? 'mt-0.5 py-0.5' : 'mt-4 py-0.5',
  ].join(' ')
}
