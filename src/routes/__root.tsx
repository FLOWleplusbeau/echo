import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
  useRouteContext,
} from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { ConvexBetterAuthProvider } from '@convex-dev/better-auth/react'

import { authClient } from '#/lib/auth-client'
import { getToken } from '#/lib/auth-server'

import appCss from '../styles.css?url'

import type { QueryClient } from '@tanstack/react-query'
import type { ConvexQueryClient } from '@convex-dev/react-query'

interface MyRouterContext {
  queryClient: QueryClient
  convexQueryClient: ConvexQueryClient
}

// Read the Better Auth token from the request cookies during SSR.
const fetchToken = createServerFn({ method: 'GET' }).handler(async () => {
  return await getToken()
})

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Echo' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  beforeLoad: async (ctx) => {
    const token = await fetchToken()
    // Authenticate server-side queries during SSR.
    if (token) ctx.context.convexQueryClient.serverHttpClient?.setAuth(token)
    return { token }
  },
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  const { convexQueryClient, token } = useRouteContext({ from: Route.id })
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <ConvexBetterAuthProvider
          client={convexQueryClient.convexClient}
          authClient={authClient}
          initialToken={token ?? null}
        >
          {children}
        </ConvexBetterAuthProvider>
        <Scripts />
      </body>
    </html>
  )
}
