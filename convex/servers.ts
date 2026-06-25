import { mutation, query } from './_generated/server'
import { v } from 'convex/values'
import type { Id } from './_generated/dataModel'
import type { MutationCtx, QueryCtx } from './_generated/server'
import {
  ONLINE_WINDOW_MS,
  getProfile,
  profileMap,
  requireUser,
} from './helpers'

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function randomCode(len = 8) {
  let s = ''
  for (let i = 0; i < len; i++)
    s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
  return s
}

async function membership(
  ctx: QueryCtx | MutationCtx,
  serverId: Id<'servers'>,
  userId: string,
) {
  return ctx.db
    .query('serverMembers')
    .withIndex('by_server_user', (q) =>
      q.eq('serverId', serverId).eq('userId', userId),
    )
    .first()
}

export async function requireMember(
  ctx: QueryCtx | MutationCtx,
  serverId: Id<'servers'>,
  userId: string,
) {
  const m = await membership(ctx, serverId, userId)
  if (!m) throw new Error('Not a member of this server')
  return m
}

export const createServer = mutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    const user = await requireUser(ctx)
    const serverId = await ctx.db.insert('servers', {
      name: name.trim().slice(0, 40) || 'New Server',
      ownerId: user._id,
      inviteCode: randomCode(),
      createdAt: Date.now(),
    })
    const catId = await ctx.db.insert('categories', {
      serverId,
      name: 'Text Channels',
      order: 0,
    })
    await ctx.db.insert('channels', {
      serverId,
      categoryId: catId,
      name: 'general',
      type: 'text',
      order: 0,
    })
    await ctx.db.insert('channels', {
      serverId,
      categoryId: catId,
      name: 'random',
      type: 'text',
      order: 1,
    })
    await ctx.db.insert('serverMembers', {
      serverId,
      userId: user._id,
      roleName: 'Owner',
      roleColor: '#f0b232',
      joinedAt: Date.now(),
    })
    return serverId
  },
})

export const listMyServers = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx)
    const memberships = await ctx.db
      .query('serverMembers')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .collect()
    const servers = await Promise.all(
      memberships.map((m) => ctx.db.get(m.serverId)),
    )
    return servers
      .filter((s): s is NonNullable<typeof s> => s !== null)
      .map((s) => ({ _id: s._id, name: s.name, iconUrl: s.iconUrl }))
  },
})

// Full server view: categories + their channels (ordered).
export const getServer = query({
  args: { serverId: v.id('servers') },
  handler: async (ctx, { serverId }) => {
    const user = await requireUser(ctx)
    await requireMember(ctx, serverId, user._id)
    const server = await ctx.db.get(serverId)
    if (!server) return null
    const categories = await ctx.db
      .query('categories')
      .withIndex('by_server', (q) => q.eq('serverId', serverId))
      .collect()
    const channels = await ctx.db
      .query('channels')
      .withIndex('by_server', (q) => q.eq('serverId', serverId))
      .collect()
    channels.sort((a, b) => a.order - b.order)
    categories.sort((a, b) => a.order - b.order)
    return {
      _id: server._id,
      name: server.name,
      iconUrl: server.iconUrl,
      inviteCode: server.inviteCode,
      ownerId: server.ownerId,
      categories: categories.map((c) => ({
        _id: c._id,
        name: c.name,
        channels: channels
          .filter((ch) => ch.categoryId === c._id)
          .map((ch) => ({ _id: ch._id, name: ch.name, topic: ch.topic })),
      })),
      uncategorized: channels
        .filter((ch) => !ch.categoryId)
        .map((ch) => ({ _id: ch._id, name: ch.name, topic: ch.topic })),
    }
  },
})

export const joinByInvite = mutation({
  args: { inviteCode: v.string() },
  handler: async (ctx, { inviteCode }) => {
    const user = await requireUser(ctx)
    const server = await ctx.db
      .query('servers')
      .withIndex('by_invite', (q) =>
        q.eq('inviteCode', inviteCode.trim().toUpperCase()),
      )
      .first()
    if (!server) throw new Error('Invalid invite code')
    const existing = await membership(ctx, server._id, user._id)
    if (!existing) {
      await ctx.db.insert('serverMembers', {
        serverId: server._id,
        userId: user._id,
        joinedAt: Date.now(),
      })
    }
    return server._id
  },
})

// Members grouped by role, each with presence — for the right-hand member list.
export const listMembers = query({
  args: { serverId: v.id('servers') },
  handler: async (ctx, { serverId }) => {
    const user = await requireUser(ctx)
    await requireMember(ctx, serverId, user._id)
    const members = await ctx.db
      .query('serverMembers')
      .withIndex('by_server', (q) => q.eq('serverId', serverId))
      .collect()
    const profiles = await profileMap(
      ctx,
      members.map((m) => m.userId),
    )
    const now = Date.now()
    const rows = await Promise.all(
      members.map(async (m) => {
        const presence = await ctx.db
          .query('presence')
          .withIndex('by_user', (q) => q.eq('userId', m.userId))
          .first()
        const online =
          presence != null && now - presence.lastSeen < ONLINE_WINDOW_MS
        const status = online ? (presence?.status ?? 'online') : 'offline'
        const prof = profiles.get(m.userId)!
        return {
          userId: m.userId,
          displayName: prof.displayName,
          avatarUrl: prof.avatarUrl,
          roleName: m.roleName ?? 'Members',
          roleColor: m.roleColor,
          status,
          online,
        }
      }),
    )
    return rows
  },
})

export const createChannel = mutation({
  args: {
    serverId: v.id('servers'),
    categoryId: v.optional(v.id('categories')),
    name: v.string(),
  },
  handler: async (ctx, { serverId, categoryId, name }) => {
    const user = await requireUser(ctx)
    await requireMember(ctx, serverId, user._id)
    const siblings = await ctx.db
      .query('channels')
      .withIndex('by_server', (q) => q.eq('serverId', serverId))
      .collect()
    return ctx.db.insert('channels', {
      serverId,
      categoryId,
      name: name.trim().toLowerCase().replace(/\s+/g, '-').slice(0, 32) || 'new-channel',
      type: 'text',
      order: siblings.length,
    })
  },
})

export const getChannelMeta = query({
  args: { channelId: v.id('channels') },
  handler: async (ctx, { channelId }) => {
    const channel = await ctx.db.get(channelId)
    if (!channel) return null
    const user = await requireUser(ctx)
    await requireMember(ctx, channel.serverId, user._id)
    return { _id: channel._id, name: channel.name, topic: channel.topic, serverId: channel.serverId }
  },
})
