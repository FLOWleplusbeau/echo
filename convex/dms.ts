import { mutation, query } from './_generated/server'
import { v } from 'convex/values'
import { ONLINE_WINDOW_MS, getProfile, requireUser } from './helpers'

function dmKey(a: string, b: string) {
  return [a, b].sort().join('__')
}

// My DM conversations, most-recent first, with the other participant's profile.
export const listMyDMs = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx)
    const memberships = await ctx.db
      .query('dmMembers')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .collect()
    const now = Date.now()
    const rows = await Promise.all(
      memberships.map(async (m) => {
        const dm = await ctx.db.get(m.dmId)
        if (!dm) return null
        const others = await ctx.db
          .query('dmMembers')
          .withIndex('by_dm', (q) => q.eq('dmId', m.dmId))
          .collect()
        const other = others.find((o) => o.userId !== user._id) ?? others[0]
        const prof = await getProfile(ctx, other.userId)
        const presence = await ctx.db
          .query('presence')
          .withIndex('by_user', (q) => q.eq('userId', other.userId))
          .first()
        const online =
          presence != null && now - presence.lastSeen < ONLINE_WINDOW_MS
        return {
          _id: dm._id,
          otherUserId: other.userId,
          displayName: prof?.displayName ?? 'User',
          avatarUrl: prof?.avatarUrl,
          statusText: prof?.statusText,
          lastMessageAt: dm.lastMessageAt,
          online,
        }
      }),
    )
    return rows
      .filter((r): r is NonNullable<typeof r> => r !== null)
      .sort((a, b) => b.lastMessageAt - a.lastMessageAt)
  },
})

// Find or create the 1:1 conversation with another user.
export const openDM = mutation({
  args: { otherUserId: v.string() },
  handler: async (ctx, { otherUserId }) => {
    const user = await requireUser(ctx)
    if (otherUserId === user._id) throw new Error('Cannot DM yourself')
    const key = dmKey(user._id, otherUserId)
    const existing = await ctx.db
      .query('dms')
      .withIndex('by_key', (q) => q.eq('key', key))
      .first()
    if (existing) return existing._id
    const dmId = await ctx.db.insert('dms', {
      key,
      createdAt: Date.now(),
      lastMessageAt: Date.now(),
    })
    await ctx.db.insert('dmMembers', { dmId, userId: user._id })
    await ctx.db.insert('dmMembers', { dmId, userId: otherUserId })
    return dmId
  },
})

// Header / profile-panel info for a single DM.
export const getDM = query({
  args: { dmId: v.id('dms') },
  handler: async (ctx, { dmId }) => {
    const user = await requireUser(ctx)
    const members = await ctx.db
      .query('dmMembers')
      .withIndex('by_dm', (q) => q.eq('dmId', dmId))
      .collect()
    if (!members.some((m) => m.userId === user._id)) return null
    const other = members.find((m) => m.userId !== user._id) ?? members[0]
    const prof = await getProfile(ctx, other.userId)
    const presence = await ctx.db
      .query('presence')
      .withIndex('by_user', (q) => q.eq('userId', other.userId))
      .first()
    const online =
      presence != null && Date.now() - presence.lastSeen < ONLINE_WINDOW_MS
    return {
      _id: dmId,
      otherUserId: other.userId,
      displayName: prof?.displayName ?? 'User',
      avatarUrl: prof?.avatarUrl,
      statusText: prof?.statusText,
      online,
    }
  },
})
