import { createFileRoute, Outlet, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { DMSidebar } from '#/components/discord/DMSidebar'
import { CreateServerDialog, AddDMDialog } from '#/components/discord/Dialogs'

export const Route = createFileRoute('/app/me')({
  validateSearch: (s: Record<string, unknown>) => ({
    create: s.create === true || s.create === 'true',
  }),
  component: MeLayout,
})

function MeLayout() {
  const me = useQuery(api.users.getMe)
  const dms = useQuery(api.dms.listMyDMs)
  const { create } = Route.useSearch()
  const navigate = useNavigate()
  const [showCreate, setShowCreate] = useState(false)
  const [showAddDM, setShowAddDM] = useState(false)

  const closeCreate = () => {
    setShowCreate(false)
    if (create) navigate({ to: '/app/me', search: { create: false } })
  }

  return (
    <>
      <DMSidebar
        dms={dms ?? []}
        me={{
          displayName: me?.displayName ?? 'User',
          avatarUrl: me?.avatarUrl,
          statusText: me?.statusText,
        }}
        onAddDM={() => setShowAddDM(true)}
      />
      <Outlet />
      {(showCreate || create) && <CreateServerDialog onClose={closeCreate} />}
      {showAddDM && <AddDMDialog onClose={() => setShowAddDM(false)} />}
    </>
  )
}
