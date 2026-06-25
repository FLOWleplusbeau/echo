import { Link, useParams } from '@tanstack/react-router'
import { Users, Plus, Sparkles, Store } from 'lucide-react'
import { cn } from '#/lib/utils'
import { Avatar, StatusDot } from './Avatar'
import { UserBar } from './UserBar'

type DM = {
  _id: string
  displayName: string
  avatarUrl?: string
  statusText?: string
  online: boolean
}

export function DMSidebar({
  dms,
  me,
  onAddDM,
}: {
  dms: Array<DM>
  me: { displayName: string; avatarUrl?: string; statusText?: string }
  onAddDM: () => void
}) {
  const params = useParams({ strict: false }) as { dmId?: string }
  return (
    <div className="flex h-full w-60 shrink-0 flex-col bg-sidebar">
      <div className="flex h-12 shrink-0 items-center border-b border-[#1f2023] px-2.5 shadow-sm">
        <button className="h-7 w-full rounded bg-[#1e1f22] px-2 text-left text-sm text-muted">
          Find or start a conversation
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2 scroll-thin">
        <Link
          to="/app/me"
          className={cn(
            'flex items-center gap-3 rounded px-2 py-2 font-medium',
            !params.dmId
              ? 'bg-active text-strong'
              : 'text-channel hover:bg-hover hover:text-normal',
          )}
        >
          <Users size={20} /> Friends
        </Link>
        <button className="flex w-full items-center gap-3 rounded px-2 py-2 font-medium text-channel hover:bg-hover hover:text-normal">
          <Sparkles size={20} /> Nitro
        </button>
        <button className="flex w-full items-center gap-3 rounded px-2 py-2 font-medium text-channel hover:bg-hover hover:text-normal">
          <Store size={20} /> Shop
        </button>

        <div className="mt-4 mb-1 flex items-center justify-between px-2">
          <span className="text-xs font-semibold tracking-wide text-muted uppercase">
            Direct Messages
          </span>
          <button
            onClick={onAddDM}
            title="Create DM"
            className="text-muted hover:text-normal"
          >
            <Plus size={16} />
          </button>
        </div>

        {dms.length === 0 && (
          <p className="px-2 py-2 text-sm text-muted">
            No conversations yet. Hit + to start one.
          </p>
        )}
        {dms.map((dm) => {
          const active = params.dmId === dm._id
          return (
            <Link
              key={dm._id}
              to="/app/me/$dmId"
              params={{ dmId: dm._id }}
              className={cn(
                'group flex items-center gap-3 rounded px-2 py-1.5',
                active
                  ? 'bg-active text-strong'
                  : 'text-channel hover:bg-hover hover:text-normal',
              )}
            >
              <div className="relative">
                <Avatar name={dm.displayName} src={dm.avatarUrl} size={32} />
                <span className="absolute -right-0.5 -bottom-0.5">
                  <StatusDot
                    status={dm.online ? 'online' : 'offline'}
                    className="h-3.5 w-3.5"
                  />
                </span>
              </div>
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate font-medium">{dm.displayName}</div>
                {dm.statusText && (
                  <div className="truncate text-xs text-muted">
                    {dm.statusText}
                  </div>
                )}
              </div>
            </Link>
          )
        })}
      </div>

      <UserBar
        displayName={me.displayName}
        avatarUrl={me.avatarUrl}
        statusText={me.statusText}
      />
    </div>
  )
}
