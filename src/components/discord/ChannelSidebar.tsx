import { useState } from 'react'
import { Link, useParams } from '@tanstack/react-router'
import { ChevronDown, Hash, Plus, Settings } from 'lucide-react'
import { cn } from '#/lib/utils'
import { UserBar } from './UserBar'

type Channel = { _id: string; name: string; topic?: string }
type Category = { _id: string; name: string; channels: Array<Channel> }

export function ChannelSidebar({
  serverId,
  serverName,
  inviteCode,
  categories,
  uncategorized,
  me,
  onCreateChannel,
}: {
  serverId: string
  serverName: string
  inviteCode: string
  categories: Array<Category>
  uncategorized: Array<Channel>
  me: { displayName: string; avatarUrl?: string; statusText?: string }
  onCreateChannel: () => void
}) {
  const params = useParams({ strict: false }) as { channelId?: string }
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const ChannelLink = ({ ch }: { ch: Channel }) => {
    const active = params.channelId === ch._id
    return (
      <Link
        to="/app/guild/$serverId/$channelId"
        params={{ serverId, channelId: ch._id }}
        className={cn(
          'group mx-2 flex items-center gap-1.5 rounded px-2 py-1.5 text-[15px]',
          active
            ? 'bg-active text-strong'
            : 'text-channel hover:bg-hover hover:text-normal',
        )}
      >
        <Hash size={18} className="shrink-0 text-muted" />
        <span className="truncate">{ch.name}</span>
      </Link>
    )
  }

  return (
    <div className="flex h-full w-60 shrink-0 flex-col bg-sidebar">
      {/* server header */}
      <button className="flex h-12 shrink-0 items-center justify-between border-b border-[#1f2023] px-4 shadow-sm transition-colors hover:bg-hover">
        <span className="truncate font-semibold text-strong">{serverName}</span>
        <ChevronDown size={18} className="text-strong" />
      </button>

      <div className="flex-1 overflow-y-auto py-3 scroll-thin">
        {uncategorized.map((ch) => (
          <ChannelLink key={ch._id} ch={ch} />
        ))}
        {categories.map((cat) => {
          const isCollapsed = collapsed[cat._id]
          return (
            <div key={cat._id} className="mt-4 first:mt-2">
              <div className="flex items-center justify-between px-3.5 pr-2">
                <button
                  onClick={() =>
                    setCollapsed((c) => ({ ...c, [cat._id]: !c[cat._id] }))
                  }
                  className="flex items-center gap-0.5 text-xs font-semibold tracking-wide text-muted uppercase hover:text-normal"
                >
                  <ChevronDown
                    size={12}
                    className={cn('transition-transform', isCollapsed && '-rotate-90')}
                  />
                  {cat.name}
                </button>
                <button
                  onClick={onCreateChannel}
                  title="Create channel"
                  className="text-muted hover:text-normal"
                >
                  <Plus size={16} />
                </button>
              </div>
              {!isCollapsed && (
                <div className="mt-1 space-y-0.5">
                  {cat.channels.map((ch) => (
                    <ChannelLink key={ch._id} ch={ch} />
                  ))}
                </div>
              )}
            </div>
          )
        })}

        <div className="mx-2 mt-4 rounded bg-[#232428] px-2 py-1.5 text-xs text-muted">
          Invite code:{' '}
          <span className="font-mono font-semibold text-normal">{inviteCode}</span>
        </div>
      </div>

      <UserBar
        displayName={me.displayName}
        avatarUrl={me.avatarUrl}
        statusText={me.statusText}
      />
    </div>
  )
}
