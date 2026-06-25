import { Avatar, StatusDot } from './Avatar'

type Member = {
  userId: string
  displayName: string
  avatarUrl?: string
  roleName: string
  roleColor?: string
  status: 'online' | 'idle' | 'dnd' | 'offline'
  online: boolean
}

export function MemberList({ members }: { members: Array<Member> }) {
  // Group by role, online members first; offline collapsed into "Offline".
  const groups = new Map<string, Array<Member>>()
  const online = members.filter((m) => m.online)
  const offline = members.filter((m) => !m.online)
  for (const m of online) {
    const key = m.roleName || 'Online'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(m)
  }
  if (offline.length) groups.set('Offline', offline)

  return (
    <aside className="hidden w-60 shrink-0 overflow-y-auto bg-sidebar py-4 scroll-thin lg:block">
      {[...groups.entries()].map(([role, rows]) => (
        <div key={role} className="mb-4">
          <h3 className="px-4 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">
            {role} — {rows.length}
          </h3>
          {rows.map((m) => (
            <div
              key={m.userId}
              className="mx-2 flex items-center gap-3 rounded px-2 py-1.5 hover:bg-hover"
            >
              <div className="relative">
                <Avatar
                  name={m.displayName}
                  src={m.avatarUrl}
                  size={32}
                  className={m.online ? '' : 'opacity-40'}
                />
                <span className="absolute -right-0.5 -bottom-0.5">
                  <StatusDot status={m.status} className="h-3.5 w-3.5" />
                </span>
              </div>
              <span
                className="truncate text-[15px] font-medium"
                style={{
                  color: m.online ? m.roleColor || '#dbdee1' : '#80848e',
                }}
              >
                {m.displayName}
              </span>
            </div>
          ))}
        </div>
      ))}
    </aside>
  )
}
