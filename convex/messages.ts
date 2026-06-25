import { mutation, query } from './_generated/server'
import { v } from 'convex/values'
import { paginationOptsValidator } from 'convex/server'
import type { Id } from './_generated/dataModel'
import type { MutationCtx, QueryCtx } from './_generated/server'
import { profileMap, requireUser } from './helpers'
import { requireMember } from './servers'

// Confirm the caller may read/write the given channel or dm, returning the
// resolved target so callers don't re-fetch.
async function authorizeTarget(
  ctx: QueryCtx | MutationCtx,
  userId: string,
  channelId?: Id<'channels'>,
  dmId?: Id<'dms'>,
) {
  if (channelId) {
    const channel = await ctx.db.get(channelId)
    if (!channel) throw new Error('Channel not found')
    await requireMember(ctx, channel.serverId, userId)
    return { kind: 'channel' as const, channel }
  }
  if (dmId) {
    const member = await ctx.db
      .query('dmMembers')
      .withIndex('by_dm', (q) => q.eq('dmId', dmId))
      .collect()
    if (!member.some((m) => m.userId === userId))
      throw new Error('Not a member of this conversation')
    return { kind: 'dm' as const }
  }
  throw new Error('Must specify a channel or dm')
}

const attachmentValidator = v.object({
  storageId: v.id('_storage'),
  name: v.string(),
  contentType: v.string(),
  size: v.number(),
})

// Reactions for a message collapsed into [{ emoji, count, mine }].
async function reactionsFor(
  ctx: QueryCtx | MutationCtx,
  messageId: Id<'messages'>,
  meId: string | null,
) {
  const rows = await ctx.db
    .query('reactions')
    .withIndex('by_message', (q) => q.eq('messageId', messageId))
    .collect()
  const byEmoji = new Map<string, { emoji: string; count: number; mine: boolean }>()
  for (const r of rows) {
    const e = byEmoji.get(r.emoji) ?? { emoji: r.emoji, count: 0, mine: false }
    e.count++
    if (meId && r.userId === meId) e.mine = true
    byEmoji.set(r.emoji, e)
  }
  return [...byEmoji.values()]
}

// Live, paginated message list (newest first; the client renders ascending).
export const list = query({
  args: {
    channelId: v.optional(v.id('channels')),
    dmId: v.optional(v.id('dms')),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, { channelId, dmId, paginationOpts }) => {
    const user = await requireUser(ctx)
    await authorizeTarget(ctx, user._id, channelId, dmId)

    const result = channelId
      ? await ctx.db
          .query('messages')
          .withIndex('by_channel', (q) => q.eq('channelId', channelId))
          .order('desc')
          .paginate(paginationOpts)
      : await ctx.db
          .query('messages')
          .withIndex('by_dm', (q) => q.eq('dmId', dmId!))
          .order('desc')
          .paginate(paginationOpts)

    const profiles = await profileMap(
      ctx,
      result.page.map((m) => m.authorId),
    )

    const page = await Promise.all(
      result.page.map(async (m) => {
        const prof = profiles.get(m.authorId)!
        const attachments = m.attachments
          ? await Promise.all(
              m.attachments.map(async (a) => ({
                ...a,
                url: await ctx.storage.getUrl(a.storageId),
              })),
            )
          : []
        return {
          _id: m._id,
          authorId: m.authorId,
          authorName: prof.displayName,
          authorAvatar: prof.avatarUrl,
          content: m.content,
          createdAt: m.createdAt,
          editedAt: m.editedAt,
          attachments,
          reactions: await reactionsFor(ctx, m._id, user._id),
        }
      }),
    )
    return { ...result, page }
  },
})

export const send = mutation({
  args: {
    channelId: v.optional(v.id('channels')),
    dmId: v.optional(v.id('dms')),
    content: v.string(),
    attachments: v.optional(v.array(attachmentValidator)),
  },
  handler: async (ctx, { channelId, dmId, content, attachments }) => {
    const user = await requireUser(ctx)
    await authorizeTarget(ctx, user._id, channelId, dmId)
    const trimmed = content.trim()
    if (!trimmed && (!attachments || attachments.length === 0))
      throw new Error('Empty message')

    const messageId = await ctx.db.insert('messages', {
      channelId,
      dmId,
      authorId: user._id,
      content: trimmed.slice(0, 4000),
      createdAt: Date.now(),
      attachments,
    })
    if (dmId) await ctx.db.patch(dmId, { lastMessageAt: Date.now() })

    // Clear my typing indicator for this target.
    const typing = channelId
      ? await ctx.db
          .query('typing')
          .withIndex('by_channel', (q) => q.eq('channelId', channelId))
          .collect()
      : await ctx.db
          .query('typing')
          .withIndex('by_dm', (q) => q.eq('dmId', dmId!))
          .collect()
    for (const t of typing)
      if (t.userId === user._id) await ctx.db.delete(t._id)

    return messageId
  },
})

export const edit = mutation({
  args: { messageId: v.id('messages'), content: v.string() },
  handler: async (ctx, { messageId, content }) => {
    const user = await requireUser(ctx)
    const msg = await ctx.db.get(messageId)
    if (!msg) throw new Error('Message not found')
    if (msg.authorId !== user._id) throw new Error('Not your message')
    await ctx.db.patch(messageId, {
      content: content.trim().slice(0, 4000),
      editedAt: Date.now(),
    })
  },
})

export const remove = mutation({
  args: { messageId: v.id('messages') },
  handler: async (ctx, { messageId }) => {
    const user = await requireUser(ctx)
    const msg = await ctx.db.get(messageId)
    if (!msg) return
    if (msg.authorId !== user._id) throw new Error('Not your message')
    const reactions = await ctx.db
      .query('reactions')
      .withIndex('by_message', (q) => q.eq('messageId', messageId))
      .collect()
    for (const r of reactions) await ctx.db.delete(r._id)
    await ctx.db.delete(messageId)
  },
})

// Attachments: client uploads to this URL, then passes the storageId to `send`.
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx)
    return ctx.storage.generateUploadUrl()
  },
})
