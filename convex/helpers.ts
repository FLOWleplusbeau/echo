import type { QueryCtx, MutationCtx } from './_generated/server'
import { authComponent } from './auth'

// The signed-in Better Auth user, or throw. Its `_id` is the user id string we
// store on app rows (authorId / userId / ownerId).
export async function requireUser(ctx: QueryCtx | MutationCtx) {
  const user = await authComponent.safeGetAuthUser(ctx)
  if (!user) throw new Error('Not authenticated')
  return user
}

export async function currentUserId(ctx: QueryCtx | MutationCtx) {
  const user = await authComponent.safeGetAuthUser(ctx)
  return user?._id ?? null
}

// App profile for a user id (display name / avatar / status).
export async function getProfile(ctx: QueryCtx | MutationCtx, userId: string) {
  return ctx.db
    .query('profiles')
    .withIndex('by_user', (q) => q.eq('userId', userId))
    .first()
}

// Batch-load profiles for many user ids into a Map keyed by userId.
export async function profileMap(
  ctx: QueryCtx | MutationCtx,
  userIds: Array<string>,
) {
  const unique = [...new Set(userIds)]
  const rows = await Promise.all(unique.map((id) => getProfile(ctx, id)))
  const map = new Map<string, { displayName: string; avatarUrl?: string }>()
  unique.forEach((id, i) => {
    const p = rows[i]
    map.set(id, {
      displayName: p?.displayName ?? 'User',
      avatarUrl: p?.avatarUrl,
    })
  })
  return map
}

// online if a heartbeat landed within the last 30s.
export const ONLINE_WINDOW_MS = 30_000
// a "typing" row counts while it's younger than this.
export const TYPING_WINDOW_MS = 6_000
