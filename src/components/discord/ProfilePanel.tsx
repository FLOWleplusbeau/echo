import { Avatar, StatusDot } from './Avatar'

export function ProfilePanel({
  displayName,
  avatarUrl,
  statusText,
  online,
  memberSince,
}: {
  displayName: string
  avatarUrl?: string
  statusText?: string
  online: boolean
  memberSince?: string
}) {
  return (
    <aside className="hidden w-[340px] shrink-0 overflow-y-auto bg-sidebar p-4 scroll-thin xl:block">
      <div className="overflow-hidden rounded-lg bg-[#232428]">
        <div className="h-24 bg-blurple" />
        <div className="px-4 pb-4">
          <div className="-mt-10 mb-3">
            <div className="relative inline-block rounded-full ring-6 ring-[#232428]">
              <Avatar name={displayName} src={avatarUrl} size={80} />
              <span className="absolute right-1 bottom-1">
                <StatusDot
                  status={online ? 'online' : 'offline'}
                  ring="ring-[#232428]"
                  className="h-5 w-5"
                />
              </span>
            </div>
          </div>
          <h2 className="text-xl font-bold text-strong">{displayName}</h2>
          <p className="text-sm text-muted">{online ? 'Online' : 'Offline'}</p>

          {statusText && (
            <div className="mt-3 border-t border-divider pt-3">
              <p className="text-sm text-normal">{statusText}</p>
            </div>
          )}

          <div className="mt-3 border-t border-divider pt-3">
            <h3 className="mb-1 text-xs font-bold tracking-wide text-strong uppercase">
              Member Since
            </h3>
            <p className="text-sm text-muted">{memberSince ?? 'Echo'}</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
