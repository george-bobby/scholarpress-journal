import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const createSSOSession = mutation({
  args: {
    token: v.string(),
    email: v.string(),
    institutionId: v.id("institutions"),
  },
  handler: async (ctx, args) => {
    const expiresAt = Date.now() + (15 * 60 * 1000); // 15 minutes
    
    return await ctx.db.insert("ssoSessions", {
      token: args.token,
      email: args.email,
      institutionId: args.institutionId,
      createdAt: Date.now(),
      expiresAt,
    });
  },
});

export const getSSOSession = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("ssoSessions")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!session || session.expiresAt < Date.now()) {
      return null;
    }

    return session;
  },
});

export const deleteSSOSession = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("ssoSessions")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (session) {
      await ctx.db.delete(session._id);
    }
  },
});

export const createOrUpdateSSOUser = mutation({
  args: {
    email: v.string(),
    institutionId: v.id("institutions"),
  },
  handler: async (ctx, args) => {
    // Check if user already exists
    const existingUser = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("email"), args.email))
      .first();

    let userId;
    let isNewUser = false;

    if (existingUser) {
      userId = existingUser._id;
    } else {
      // Create new user
      userId = await ctx.db.insert("users", {
        email: args.email,
        name: args.email.split("@")[0],
        emailVerificationTime: Date.now(),
      });
      isNewUser = true;
    }

    // Check if user is already a member of the institution
    const existingMembership = await ctx.db
      .query("institutionMembers")
      .withIndex("by_user_institution", (q) => 
        q.eq("userId", userId).eq("institutionId", args.institutionId)
      )
      .first();

    if (!existingMembership) {
      // Create institution membership
      await ctx.db.insert("institutionMembers", {
        userId,
        institutionId: args.institutionId,
        email: args.email,
        role: "member",
        status: "active", // Auto-approve SSO users
        joinedAt: Date.now(),
      });

      // Update institution member count
      const institution = await ctx.db.get(args.institutionId);
      if (institution) {
        await ctx.db.patch(args.institutionId, {
          memberCount: (institution.memberCount || 0) + 1,
        });
      }
    }

    return { userId, isNewUser };
  },
});
