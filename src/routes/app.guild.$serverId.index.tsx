import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'

export const Route = createFileRoute('/app/guild/$serverId/')({
  component: ServerIndex,
})

function ServerIndex() {
  const { serverId } = Route.useParams()
  const id = serverId as Id<'servers'>
  const server = useQuery(api.servers.getServer, { serverId: id })
  const navigate = useNavigate()

  // Jump to the first channel as soon as we know it.
  useEffect(() => {
    if (!server) return
    const first =
      server.uncategorized[0] ?? server.categories.flatMap((c) => c.channels)[0]
    if (first)
      navigate({
        to: '/app/guild/$serverId/$channelId',
        params: { serverId, channelId: first._id },
        replace: true,
      })
  }, [server, serverId, navigate])

  return (
    <div className="flex flex-1 items-center justify-center bg-chat text-muted">
      {server && server.categories.every((c) => c.channels.length === 0)
        ? 'No channels yet.'
        : 'Opening…'}
    </div>
  )
}
