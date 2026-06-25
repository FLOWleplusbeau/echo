import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

// App data. Better Auth's own tables (users, sessions, accounts, jwks, …) live
// inside the `betterAuth` component, so we reference the auth user by its id
// **string** (`userId` / `authorId`), never `v.id('users')`.
export default defineSchema({
  // App-side profile keyed by the Better Auth user id. Holds the bits we render
  // everywhere (display name, avatar, custom status).
  profiles: defineTable({
    userId: v.string(),
    displayName: v.string(),
    avatarUrl: v.optional(v.string()),
    statusText: v.optional(v.string()),
    // Marks rows created by the seed script (display-only, no real account).
    demo: v.optional(v.boolean()),
  }).index('by_user', ['userId']),

  // A server (guild). Joined via its short `inviteCode`.
  servers: defineTable({
    name: v.string(),
    iconUrl: v.optional(v.string()),
    ownerId: v.string(),
    inviteCode: v.string(),
    createdAt: v.number(),
  }).index('by_invite', ['inviteCode']),

  serverMembers: defineTable({
    serverId: v.id('servers'),
    userId: v.string(),
    roleName: v.optional(v.string()),
    roleColor: v.optional(v.string()),
    joinedAt: v.number(),
  })
    .index('by_server', ['serverId'])
    .index('by_user', ['userId'])
    .index('by_server_user', ['serverId', 'userId']),

  categories: defineTable({
    serverId: v.id('servers'),
    name: v.string(),
    order: v.number(),
  }).index('by_server', ['serverId']),

  channels: defineTable({
    serverId: v.id('servers'),
    categoryId: v.optional(v.id('categories')),
    name: v.string(),
    type: v.literal('text'),
    topic: v.optional(v.string()),
    order: v.number(),
  }).index('by_server', ['serverId']),

  // A 1:1 direct-message conversation. `key` is the two user ids sorted and
  // joined, so a pair maps to exactly one conversation.
  dms: defineTable({
    key: v.string(),
    createdAt: v.number(),
    lastMessageAt: v.number(),
  }).index('by_key', ['key']),

  dmMembers: defineTable({
    dmId: v.id('dms'),
    userId: v.string(),
  })
    .index('by_user', ['userId'])
    .index('by_dm', ['dmId']),

  // A message in either a server channel OR a DM (exactly one of the two ids).
  messages: defineTable({
    channelId: v.optional(v.id('channels')),
    dmId: v.optional(v.id('dms')),
    authorId: v.string(),
    content: v.string(),
    createdAt: v.number(),
    editedAt: v.optional(v.number()),
    attachments: v.optional(
      v.array(
        v.object({
          storageId: v.id('_storage'),
          name: v.string(),
          contentType: v.string(),
          size: v.number(),
        }),
      ),
    ),
  })
    .index('by_channel', ['channelId'])
    .index('by_dm', ['dmId']),

  reactions: defineTable({
    messageId: v.id('messages'),
    userId: v.string(),
    emoji: v.string(),
  })
    .index('by_message', ['messageId'])
    .index('by_message_user_emoji', ['messageId', 'userId', 'emoji']),

  // Coarse online presence: a heartbeat updates `lastSeen`; online = recent.
  presence: defineTable({
    userId: v.string(),
    lastSeen: v.number(),
    status: v.union(
      v.literal('online'),
      v.literal('idle'),
      v.literal('dnd'),
      v.literal('offline'),
    ),
  }).index('by_user', ['userId']),

  // Ephemeral "is typing" rows, scoped to a channel or dm. Cleaned by cron.
  typing: defineTable({
    channelId: v.optional(v.id('channels')),
    dmId: v.optional(v.id('dms')),
    userId: v.string(),
    updatedAt: v.number(),
  })
    .index('by_channel', ['channelId'])
    .index('by_dm', ['dmId']),
})
