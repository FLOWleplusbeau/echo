import { mutation } from './_generated/server'
import { v } from 'convex/values'
import { requireUser } from './helpers'

// Toggle one emoji reaction by the current user on a message.
export const toggle = mutation({
  args: { messageId: v.id('messages'), emoji: v.string() },
  handler: async (ctx, { messageId, emoji }) => {
    const user = await requireUser(ctx)
    const msg = await ctx.db.get(messageId)
    if (!msg) throw new Error('Message not found')
    const existing = await ctx.db
      .query('reactions')
      .withIndex('by_message_user_emoji', (q) =>
        q.eq('messageId', messageId).eq('userId', user._id).eq('emoji', emoji),
      )
      .first()
    if (existing) {
      await ctx.db.delete(existing._id)
      return { added: false }
    }
    await ctx.db.insert('reactions', { messageId, userId: user._id, emoji })
    return { added: true }
  },
})
