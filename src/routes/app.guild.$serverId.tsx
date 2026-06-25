import { createFileRoute, Outlet } from '@tanstack/react-router'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import { ChannelSidebar } from '#/components/discord/ChannelSidebar'
import { MemberList } from '#/components/discord/MemberList'

export const Route = createFileRoute('/app/guild/$serverId')({
  component: ServerLayout,
})

function ServerLayout() {
  const { serverId } = Route.useParams()
  const id = serverId as Id<'servers'>
  const server = useQuery(api.servers.getServer, { serverId: id })
  const members = useQuery(api.servers.listMembers, { serverId: id })
  const me = useQuery(api.users.getMe)
  const createChannel = useMutation(api.servers.createChannel)

  if (server === undefined)
    return <div className="flex-1 bg-chat" />
  if (server === null)
    return (
      <div className="flex flex-1 items-center justify-center bg-chat text-muted">
        Server not found or you&apos;re not a member.
      </div>
    )

  const onCreateChannel = async () => {
    const name = window.prompt('New channel name')
    if (!name) return
    const categoryId = server.categories[0]?._id
    await createChannel({ serverId: id, categoryId, name })
  }

  return (
    <>
      <ChannelSidebar
        serverId={serverId}
        serverName={server.name}
        inviteCode={server.inviteCode}
        categories={server.categories}
        uncategorized={server.uncategorized}
        me={{
          displayName: me?.displayName ?? 'User',
          avatarUrl: me?.avatarUrl,
          statusText: me?.statusText,
        }}
        onCreateChannel={onCreateChannel}
      />
      <Outlet />
      <MemberList members={members ?? []} />
    </>
  )
}
