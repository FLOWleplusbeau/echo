import { Link, useParams } from '@tanstack/react-router'
import { Plus, Compass } from 'lucide-react'
import { cn } from '#/lib/utils'

type Server = { _id: string; name: string; iconUrl?: string }

function RailIcon({
  active,
  children,
  to,
  params,
  label,
  rounded = false,
}: {
  active: boolean
  children: React.ReactNode
  to: string
  params?: Record<string, string>
  label: string
  rounded?: boolean
}) {
  return (
    <div className="group relative flex w-full justify-center">
      {/* left pill indicator */}
      <span
        className={cn(
          'absolute left-0 w-1 rounded-r-full bg-white transition-all',
          active ? 'h-10' : 'h-2 opacity-0 group-hover:h-5 group-hover:opacity-100',
        )}
      />
      <Link
        to={to}
        params={params as never}
        title={label}
        className={cn(
          'flex h-12 w-12 items-center justify-center overflow-hidden bg-sidebar text-strong transition-all duration-200',
          'hover:rounded-2xl hover:bg-blurple hover:text-white',
          active ? 'rounded-2xl bg-blurple text-white' : 'rounded-3xl',
          rounded && 'rounded-2xl',
        )}
      >
        {children}
      </Link>
    </div>
  )
}

export function ServerRail({ servers }: { servers: Array<Server> }) {
  const params = useParams({ strict: false }) as { serverId?: string }
  const activeServer = params.serverId
  return (
    <nav className="flex h-full w-[72px] shrink-0 flex-col items-center gap-2 bg-rail py-3 scroll-thin overflow-y-auto">
      <RailIcon to="/app/me" active={!activeServer} label="Direct Messages">
        <span className="text-2xl font-bold">E</span>
      </RailIcon>
      <div className="my-1 h-0.5 w-8 rounded-full bg-divider" />
      {servers.map((s) => (
        <RailIcon
          key={s._id}
          to="/app/guild/$serverId"
          params={{ serverId: s._id }}
          active={activeServer === s._id}
          label={s.name}
        >
          {s.iconUrl ? (
            <img src={s.iconUrl} alt={s.name} className="h-full w-full object-cover" />
          ) : (
            <span className="text-sm font-semibold">
              {s.name.slice(0, 2).toUpperCase()}
            </span>
          )}
        </RailIcon>
      ))}
      <Link
        to="/app/me"
        search={{ create: true } as never}
        title="Add a server"
        className="flex h-12 w-12 items-center justify-center rounded-3xl bg-sidebar text-online transition-all duration-200 hover:rounded-2xl hover:bg-online hover:text-white"
      >
        <Plus size={24} />
      </Link>
      <Link
        to="/app/me"
        title="Explore"
        className="flex h-12 w-12 items-center justify-center rounded-3xl bg-sidebar text-online transition-all duration-200 hover:rounded-2xl hover:bg-online hover:text-white"
      >
        <Compass size={22} />
      </Link>
    </nav>
  )
}
