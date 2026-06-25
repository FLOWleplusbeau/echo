import { createFileRoute, Outlet, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useConvexAuth, useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { ServerRail } from '#/components/discord/ServerRail'

export const Route = createFileRoute('/app')({ component: AppLayout })

function AppLayout() {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const navigate = useNavigate()
  // Only query once the auth token is attached, or the server rejects us.
  const me = useQuery(api.users.getMe, isAuthenticated ? {} : 'skip')
  const servers = useQuery(
    api.servers.listMyServers,
    isAuthenticated ? {} : 'skip',
  )
  const ensureProfile = useMutation(api.users.ensureProfile)
  const heartbeat = useMutation(api.presence.heartbeat)

  // Redirect unauthenticated visitors to login — but only after a short grace
  // period, since on a full page load the auth token resolves asynchronously
  // and `isAuthenticated` is briefly false before the session is restored.
  useEffect(() => {
    if (isLoading || isAuthenticated) return
    const id = setTimeout(() => navigate({ to: '/login' }), 1500)
    return () => clearTimeout(id)
  }, [isLoading, isAuthenticated, navigate])

  // Create profile once, then keep presence warm with a heartbeat.
  useEffect(() => {
    if (!isAuthenticated) return
    void ensureProfile()
    void heartbeat({ status: 'online' })
    const id = setInterval(() => void heartbeat({ status: 'online' }), 15_000)
    return () => clearInterval(id)
  }, [isAuthenticated, ensureProfile, heartbeat])

  if (isLoading || (isAuthenticated && me === undefined)) {
    return (
      <div className="flex h-screen items-center justify-center bg-rail text-muted">
        Loading…
      </div>
    )
  }
  if (!isAuthenticated) return null

  return (
    <div className="flex h-screen w-screen overflow-hidden">
      <ServerRail servers={servers ?? []} />
      <Outlet />
    </div>
  )
}
