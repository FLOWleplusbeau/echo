import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import { ChatArea } from '#/components/discord/ChatArea'

export const Route = createFileRoute('/app/guild/$serverId/$channelId')({
  component: ChannelView,
})

function ChannelView() {
  const { channelId } = Route.useParams()
  const id = channelId as Id<'channels'>
  const channel = useQuery(api.servers.getChannelMeta, { channelId: id })

  if (channel === undefined) return <div className="flex-1 bg-chat" />
  if (channel === null)
    return (
      <div className="flex flex-1 items-center justify-center bg-chat text-muted">
        Channel not found.
      </div>
    )

  return (
    <ChatArea
      channelId={id}
      title={channel.name}
      topic={channel.topic}
      placeholder={`Message #${channel.name}`}
      emptyTitle={`Welcome to #${channel.name}!`}
      emptySubtitle={`This is the start of the #${channel.name} channel.`}
    />
  )
}
