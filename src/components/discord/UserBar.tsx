import { Mic, Headphones, Settings } from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import { Avatar, StatusDot } from './Avatar'
import { authClient } from '#/lib/auth-client'

export function UserBar({
  displayName,
  avatarUrl,
  statusText,
}: {
  displayName: string
  avatarUrl?: string
  statusText?: string
}) {
  const navigate = useNavigate()
  const signOut = async () => {
    await authClient.signOut()
    navigate({ to: '/login' })
  }
  return (
    <div className="mt-auto flex items-center gap-2 bg-[#232428] px-2 py-1.5">
      <div className="relative">
        <Avatar name={displayName} src={avatarUrl} size={32} />
        <span className="absolute -right-0.5 -bottom-0.5">
          <StatusDot status="online" ring="ring-[#232428]" className="h-3 w-3" />
        </span>
      </div>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-sm font-semibold text-strong">
          {displayName}
        </div>
        <div className="truncate text-xs text-muted">
          {statusText ?? 'Online'}
        </div>
      </div>
      <div className="flex items-center text-muted">
        <button className="rounded p-1.5 hover:bg-hover hover:text-normal">
          <Mic size={18} />
        </button>
        <button className="rounded p-1.5 hover:bg-hover hover:text-normal">
          <Headphones size={18} />
        </button>
        <button
          onClick={signOut}
          title="Sign out"
          className="rounded p-1.5 hover:bg-hover hover:text-normal"
        >
          <Settings size={18} />
        </button>
      </div>
    </div>
  )
}
