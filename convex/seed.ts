import { internalMutation } from './_generated/server'
import { v } from 'convex/values'
import type { Id } from './_generated/dataModel'

// Demo cast — display-only profiles (no real Better Auth accounts). The `userId`
// values are stable `demo:*` strings so the seed is idempotent-ish.
const CAST = [
  { id: 'demo:grace', name: 'Grace Hopper', role: 'Admin', color: '#f0b232', online: true, status: 'online', bio: 'Compiling the future.' },
  { id: 'demo:linus', name: 'Linus T.', role: 'Engineering', color: '#23a55a', online: true, status: 'online', bio: 'Just for fun.' },
  { id: 'demo:margaret', name: 'Margaret H.', role: 'Engineering', color: '#23a55a', online: true, status: 'dnd', bio: 'Software is eating the world.' },
  { id: 'demo:alan', name: 'Alan Turing', role: 'Engineering', color: '#23a55a', online: false, status: 'offline', bio: 'Can machines think?' },
  { id: 'demo:ada2', name: 'Katherine J.', role: 'Design', color: '#eb459e', online: true, status: 'idle', bio: 'Numbers don’t lie.' },
  { id: 'demo:don', name: 'Don Norman', role: 'Design', color: '#eb459e', online: true, status: 'online', bio: 'Affordances everywhere.' },
  { id: 'demo:tim', name: 'Tim B-L', role: 'Members', color: undefined, online: false, status: 'offline', bio: 'This is for everyone.' },
  { id: 'demo:radia', name: 'Radia P.', role: 'Members', color: undefined, online: true, status: 'online', bio: 'Spanning trees.' },
]

const DAY = 24 * 60 * 60 * 1000

// Wipe all app-domain data (keeps Better Auth users + real profiles). Used to
// reset before a clean re-seed.
export const clearAll = internalMutation({
  args: {},
  handler: async (ctx) => {
    const tables = [
      'servers',
      'serverMembers',
      'categories',
      'channels',
      'dms',
      'dmMembers',
      'messages',
      'reactions',
      'typing',
      'presence',
    ] as const
    for (const t of tables) {
      const rows = await ctx.db.query(t).collect()
      for (const r of rows) await ctx.db.delete(r._id)
    }
    // Drop demo-only profiles (keep real users' profiles).
    const demoProfiles = await ctx.db
      .query('profiles')
      .filter((q) => q.eq(q.field('demo'), true))
      .collect()
    for (const p of demoProfiles) await ctx.db.delete(p._id)
    return { cleared: tables.length }
  },
})

// Demo-only helpers to exercise realtime updates from "another user" without a
// second logged-in browser (cross-client message + typing proof).
export const demoSend = internalMutation({
  args: { channelId: v.id('channels'), authorId: v.string(), content: v.string() },
  handler: async (ctx, { channelId, authorId, content }) => {
    return ctx.db.insert('messages', {
      channelId,
      authorId,
      content,
      createdAt: Date.now(),
    })
  },
})

export const demoTyping = internalMutation({
  args: { channelId: v.id('channels'), userId: v.string() },
  handler: async (ctx, { channelId, userId }) => {
    await ctx.db.insert('typing', { channelId, userId, updatedAt: Date.now() })
  },
})

export const seed = internalMutation({
  args: { userId: v.optional(v.string()) },
  handler: async (ctx, { userId }) => {
    // Resolve the real (signed-in) user to attach as a member + DM partner.
    let realUserId = userId
    if (!realUserId) {
      const real = await ctx.db
        .query('profiles')
        .filter((q) => q.neq(q.field('demo'), true))
        .first()
      realUserId = real?.userId
    }

    const now = Date.now()

    // 1) Demo profiles + presence.
    for (const c of CAST) {
      const existing = await ctx.db
        .query('profiles')
        .withIndex('by_user', (q) => q.eq('userId', c.id))
        .first()
      if (!existing) {
        await ctx.db.insert('profiles', {
          userId: c.id,
          displayName: c.name,
          statusText: c.bio,
          demo: true,
        })
      }
      const pres = await ctx.db
        .query('presence')
        .withIndex('by_user', (q) => q.eq('userId', c.id))
        .first()
      const presPatch = {
        // Future-date online demo users so they stay "online" for the demo
        // (presence is otherwise a 30s heartbeat window).
        lastSeen: c.online ? now + 365 * DAY : now - 3 * DAY,
        status: c.status as 'online' | 'idle' | 'dnd' | 'offline',
      }
      if (pres) await ctx.db.patch(pres._id, presPatch)
      else await ctx.db.insert('presence', { userId: c.id, ...presPatch })
    }

    // 2) The demo server.
    const serverId = await ctx.db.insert('servers', {
      name: 'Echo Labs',
      ownerId: CAST[0].id,
      inviteCode: 'ECHOLABS',
      createdAt: now - 30 * DAY,
    })

    const infoCat = await ctx.db.insert('categories', {
      serverId,
      name: 'Information',
      order: 0,
    })
    const generalCat = await ctx.db.insert('categories', {
      serverId,
      name: 'Text Channels',
      order: 1,
    })

    const mkChannel = (
      name: string,
      categoryId: Id<'categories'>,
      order: number,
      topic?: string,
    ) =>
      ctx.db.insert('channels', {
        serverId,
        categoryId,
        name,
        type: 'text' as const,
        order,
        topic,
      })

    await mkChannel('announcements', infoCat, 0, 'Official updates')
    await mkChannel('rules', infoCat, 1)
    const generalId = await mkChannel('general', generalCat, 2, 'Hang out here')
    await mkChannel('random', generalCat, 3)
    const devId = await mkChannel('dev', generalCat, 4, 'Shipping things')
    await mkChannel('design', generalCat, 5)

    // 3) Members (demo cast + the real user).
    for (const c of CAST) {
      await ctx.db.insert('serverMembers', {
        serverId,
        userId: c.id,
        roleName: c.role,
        roleColor: c.color,
        joinedAt: now - 20 * DAY,
      })
    }
    if (realUserId) {
      await ctx.db.insert('serverMembers', {
        serverId,
        userId: realUserId,
        roleName: 'Members',
        joinedAt: now,
      })
    }

    // 4) Messages in #general (spread across two days for date dividers).
    const post = async (
      channelId: Id<'channels'>,
      authorId: string,
      content: string,
      ts: number,
      emojis?: Array<{ emoji: string; by: Array<string> }>,
    ) => {
      const id = await ctx.db.insert('messages', {
        channelId,
        authorId,
        content,
        createdAt: ts,
      })
      if (emojis)
        for (const e of emojis)
          for (const by of e.by)
            await ctx.db.insert('reactions', {
              messageId: id,
              userId: by,
              emoji: e.emoji,
            })
      return id
    }

    let t = now - DAY - 5 * 60 * 60 * 1000
    const step = () => (t += 4 * 60 * 1000)
    await post(generalId, 'demo:grace', 'Morning everyone! Standup in 10 ☕', step())
    await post(generalId, 'demo:linus', 'on my way', step())
    await post(
      generalId,
      'demo:margaret',
      'Pushed the fix for the pagination bug last night — please pull main.',
      step(),
      [{ emoji: '🙌', by: ['demo:grace', 'demo:don', 'demo:radia'] }],
    )
    await post(generalId, 'demo:don', 'You’re a legend 🔥', step(), [
      { emoji: '🔥', by: ['demo:linus', 'demo:grace'] },
    ])
    await post(
      generalId,
      'demo:radia',
      'Quick q: are we keeping the reactions feature in the v1 demo?',
      step(),
    )
    await post(generalId, 'demo:grace', 'Yep — it shows off live updates nicely.', step())

    // next day
    t = now - 6 * 60 * 60 * 1000
    await post(
      generalId,
      'demo:margaret',
      'The realtime stuff is honestly wild. New messages just appear on every screen, no refresh.',
      step(),
      [
        { emoji: '👍', by: ['demo:grace', 'demo:linus', 'demo:don', 'demo:radia'] },
        { emoji: '⚡', by: ['demo:grace'] },
      ],
    )
    await post(generalId, 'demo:linus', 'That’s Convex doing the heavy lifting.', step())
    await post(
      generalId,
      'demo:ada2',
      'Design review for the new profile panel at 3pm 👀',
      step(),
    )
    await post(generalId, 'demo:grace', 'See you all there 🎉', step(), [
      { emoji: '🎉', by: ['demo:don', 'demo:radia', 'demo:margaret'] },
    ])

    // #dev a couple
    await post(devId, 'demo:linus', 'CI is green ✅', now - 2 * 60 * 60 * 1000)
    await post(
      devId,
      'demo:margaret',
      'Deploying to preview now.',
      now - 100 * 60 * 1000,
    )

    // 5) DMs with the real user.
    if (realUserId) {
      const mkDM = async (other: string, msgs: Array<[string, string, number]>) => {
        const key = [realUserId!, other].sort().join('__')
        const dmId = await ctx.db.insert('dms', {
          key,
          createdAt: now - 2 * DAY,
          lastMessageAt: msgs[msgs.length - 1][2],
        })
        await ctx.db.insert('dmMembers', { dmId, userId: realUserId! })
        await ctx.db.insert('dmMembers', { dmId, userId: other })
        for (const [authorId, content, ts] of msgs)
          await ctx.db.insert('messages', { dmId, authorId, content, createdAt: ts })
        return dmId
      }
      await mkDM('demo:grace', [
        ['demo:grace', 'Hey! Did you get a chance to look at the PR?', now - DAY],
        [realUserId, 'yep, just left a couple comments', now - DAY + 3 * 60 * 1000],
        ['demo:grace', 'Amazing, thank you 🙏', now - DAY + 5 * 60 * 1000],
      ])
      await mkDM('demo:linus', [
        ['demo:linus', 'lunch?', now - 3 * 60 * 60 * 1000],
        [realUserId, 'sure, 12:30?', now - 3 * 60 * 60 * 1000 + 60 * 1000],
        ['demo:linus', 'perfect', now - 3 * 60 * 60 * 1000 + 2 * 60 * 1000],
      ])
    }

    return { serverId, members: CAST.length + (realUserId ? 1 : 0) }
  },
})
