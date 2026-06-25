import { mutation, query } from './_generated/server'
import { v } from 'convex/values'
import { TYPING_WINDOW_MS, profileMap, requireUser } from './helpers'

const statusValidator = v.union(
  v.literal('online'),
  v.literal('idle'),
  v.literal('dnd'),
  v.literal('offline'),
)

// Heartbeat: the app shell calls this on an interval to keep presence fresh.
export const heartbeat = mutation({
  args: { status: v.optional(statusValidator) },
  handler: async (ctx, { status }) => {
    const user = await requireUser(ctx)
    const existing = await ctx.db
      .query('presence')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .first()
    const patch = { lastSeen: Date.now(), status: status ?? 'online' }
    if (existing) await ctx.db.patch(existing._id, patch)
    else await ctx.db.insert('presence', { userId: user._id, ...patch })
  },
})

// Mark the current user as typing in a channel or dm (throttled by the client).
export const setTyping = mutation({
  args: {
    channelId: v.optional(v.id('channels')),
    dmId: v.optional(v.id('dms')),
  },
  handler: async (ctx, { channelId, dmId }) => {
    const user = await requireUser(ctx)
    const rows = channelId
      ? await ctx.db
          .query('typing')
          .withIndex('by_channel', (q) => q.eq('channelId', channelId))
          .collect()
      : await ctx.db
          .query('typing')
          .withIndex('by_dm', (q) => q.eq('dmId', dmId!))
          .collect()
    const mine = rows.find((r) => r.userId === user._id)
    if (mine) await ctx.db.patch(mine._id, { updatedAt: Date.now() })
    else
      await ctx.db.insert('typing', {
        channelId,
        dmId,
        userId: user._id,
        updatedAt: Date.now(),
      })
  },
})

// Who is currently typing here (excluding me), as display names.
export const listTyping = query({
  args: {
    channelId: v.optional(v.id('channels')),
    dmId: v.optional(v.id('dms')),
  },
  handler: async (ctx, { channelId, dmId }) => {
    const user = await requireUser(ctx)
    if (!channelId && !dmId) return []
    const rows = channelId
      ? await ctx.db
          .query('typing')
          .withIndex('by_channel', (q) => q.eq('channelId', channelId))
          .collect()
      : await ctx.db
          .query('typing')
          .withIndex('by_dm', (q) => q.eq('dmId', dmId!))
          .collect()
    const now = Date.now()
    const active = rows.filter(
      (r) => r.userId !== user._id && now - r.updatedAt < TYPING_WINDOW_MS,
    )
    const profiles = await profileMap(
      ctx,
      active.map((r) => r.userId),
    )
    return active.map((r) => profiles.get(r.userId)!.displayName)
  },
})
