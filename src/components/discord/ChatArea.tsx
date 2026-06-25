import { usePaginatedQuery, useMutation, useQuery } from 'convex/react'
import { Hash, Bell, Pin, Users as UsersIcon, Inbox, Search } from 'lucide-react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { MessageList, type ChatMessage } from './MessageList'
import { MessageInput } from './MessageInput'
import { TypingIndicator } from './MessagePieces'

export function ChatArea({
  channelId,
  dmId,
  title,
  topic,
  isDM,
  placeholder,
  emptyTitle,
  emptySubtitle,
}: {
  channelId?: Id<'channels'>
  dmId?: Id<'dms'>
  title: string
  topic?: string
  isDM?: boolean
  placeholder: string
  emptyTitle: string
  emptySubtitle: string
}) {
  const { results, status, loadMore } = usePaginatedQuery(
    api.messages.list,
    channelId ? { channelId } : dmId ? { dmId } : 'skip',
    { initialNumItems: 40 },
  )
  const typing = useQuery(
    api.presence.listTyping,
    channelId ? { channelId } : dmId ? { dmId } : 'skip',
  )
  const toggleReaction = useMutation(api.reactions.toggle)

  // The query returns newest-first; render ascending (oldest at top).
  const messages = [...(results as Array<ChatMessage>)].reverse()

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-chat">
      {/* top bar */}
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-[#1f2023] px-4 shadow-sm">
        {isDM ? (
          <span className="font-semibold text-strong">@ {title}</span>
        ) : (
          <>
            <Hash size={22} className="text-muted" />
            <span className="font-semibold text-strong">{title}</span>
          </>
        )}
        {topic && (
          <>
            <span className="mx-2 h-5 w-px bg-divider" />
            <span className="truncate text-sm text-muted">{topic}</span>
          </>
        )}
        <div className="ml-auto flex items-center gap-4 text-muted">
          <Bell size={20} className="hover:text-normal" />
          <Pin size={20} className="hover:text-normal" />
          {!isDM && <UsersIcon size={20} className="hover:text-normal" />}
          <Inbox size={20} className="hover:text-normal" />
          <div className="flex items-center rounded bg-rail px-2 py-1 text-sm">
            <input
              placeholder="Search"
              className="w-32 bg-transparent text-normal placeholder:text-muted focus:outline-none"
            />
            <Search size={16} />
          </div>
        </div>
      </header>

      {status === 'CanLoadMore' && (
        <button
          onClick={() => loadMore(40)}
          className="py-2 text-center text-sm text-link hover:underline"
        >
          Load older messages
        </button>
      )}

      <MessageList
        messages={messages}
        onToggleReaction={(messageId, emoji) =>
          toggleReaction({ messageId: messageId as Id<'messages'>, emoji })
        }
        emptyTitle={emptyTitle}
        emptySubtitle={emptySubtitle}
      />

      <TypingIndicator names={typing ?? []} />
      <MessageInput placeholder={placeholder} channelId={channelId} dmId={dmId} />
    </div>
  )
}
