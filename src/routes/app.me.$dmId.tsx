import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import { ChatArea } from '#/components/discord/ChatArea'
import { ProfilePanel } from '#/components/discord/ProfilePanel'

export const Route = createFileRoute('/app/me/$dmId')({ component: DMView })

function DMView() {
  const { dmId } = Route.useParams()
  const id = dmId as Id<'dms'>
  const dm = useQuery(api.dms.getDM, { dmId: id })

  if (dm === undefined)
    return <div className="flex-1 bg-chat" />
  if (dm === null)
    return (
      <div className="flex flex-1 items-center justify-center bg-chat text-muted">
        Conversation not found.
      </div>
    )

  return (
    <>
      <ChatArea
        dmId={id}
        title={dm.displayName}
        isDM
        placeholder={`Message @${dm.displayName}`}
        emptyTitle={dm.displayName}
        emptySubtitle={`This is the beginning of your direct message history with ${dm.displayName}.`}
      />
      <ProfilePanel
        displayName={dm.displayName}
        avatarUrl={dm.avatarUrl}
        statusText={dm.statusText}
        online={dm.online}
      />
    </>
  )
}
