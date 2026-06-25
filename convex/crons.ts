import { cronJobs } from 'convex/server'
import { internal } from './_generated/api'
import { internalMutation } from './_generated/server'

// Remove stale ephemeral rows: typing indicators and long-offline presence.
export const cleanupEphemeral = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now()
    const staleTyping = await ctx.db
      .query('typing')
      .filter((q) => q.lt(q.field('updatedAt'), now - 60_000))
      .collect()
    for (const t of staleTyping) await ctx.db.delete(t._id)

    const stalePresence = await ctx.db
      .query('presence')
      .filter((q) => q.lt(q.field('lastSeen'), now - 24 * 60 * 60 * 1000))
      .collect()
    for (const p of stalePresence) await ctx.db.delete(p._id)

    return { typing: staleTyping.length, presence: stalePresence.length }
  },
})

const crons = cronJobs()
crons.interval(
  'cleanup ephemeral rows',
  { minutes: 30 },
  internal.crons.cleanupEphemeral,
)
export default crons
