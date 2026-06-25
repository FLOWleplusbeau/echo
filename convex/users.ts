import { mutation, query } from './_generated/server'
import { v } from 'convex/values'
import { authComponent } from './auth'
import { getProfile, requireUser } from './helpers'

// Current user: the Better Auth identity + the app profile (display name etc.).
export const getMe = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    if (!user) return null
    const profile = await getProfile(ctx, user._id)
    return {
      userId: user._id,
      email: user.email,
      name: user.name,
      image: user.image ?? undefined,
      displayName: profile?.displayName ?? user.name ?? 'User',
      avatarUrl: profile?.avatarUrl ?? user.image ?? undefined,
      statusText: profile?.statusText,
    }
  },
})

// Create the profile on first sign-in if missing. Called once by the app shell.
export const ensureProfile = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx)
    const existing = await getProfile(ctx, user._id)
    if (existing) return existing._id
    return ctx.db.insert('profiles', {
      userId: user._id,
      displayName: user.name ?? user.email?.split('@')[0] ?? 'User',
      avatarUrl: user.image ?? undefined,
    })
  },
})

export const updateProfile = mutation({
  args: {
    displayName: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    statusText: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx)
    const existing = await getProfile(ctx, user._id)
    const patch = {
      ...(args.displayName !== undefined && {
        displayName: args.displayName.trim().slice(0, 32) || 'User',
      }),
      ...(args.avatarUrl !== undefined && { avatarUrl: args.avatarUrl }),
      ...(args.statusText !== undefined && { statusText: args.statusText }),
    }
    if (existing) {
      await ctx.db.patch(existing._id, patch)
      return existing._id
    }
    return ctx.db.insert('profiles', {
      userId: user._id,
      displayName: args.displayName?.trim().slice(0, 32) || 'User',
      avatarUrl: args.avatarUrl,
      statusText: args.statusText,
    })
  },
})

// Find people to DM, by display-name substring (case-insensitive).
export const searchUsers = query({
  args: { q: v.string() },
  handler: async (ctx, { q }) => {
    const me = await requireUser(ctx)
    const needle = q.trim().toLowerCase()
    if (!needle) return []
    const profiles = await ctx.db.query('profiles').take(200)
    return profiles
      .filter(
        (p) =>
          p.userId !== me._id &&
          p.displayName.toLowerCase().includes(needle),
      )
      .slice(0, 10)
      .map((p) => ({
        userId: p.userId,
        displayName: p.displayName,
        avatarUrl: p.avatarUrl,
      }))
  },
})
