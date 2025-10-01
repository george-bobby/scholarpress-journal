import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const createInstitution = mutation({
  args: {
    name: v.string(),
    domain: v.string(),
    type: v.union(v.literal("university"), v.literal("research_institute"), v.literal("corporate")),
    country: v.string(),
    contactEmail: v.string(),
    website: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if user is admin
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (profile?.role !== "admin") {
      throw new Error("Not authorized to create institutions");
    }

    // Check if domain already exists
    const existingInstitution = await ctx.db
      .query("institutions")
      .withIndex("by_domain", (q) => q.eq("domain", args.domain))
      .first();

    if (existingInstitution) {
      throw new Error("Institution with this domain already exists");
    }

    return await ctx.db.insert("institutions", {
      ...args,
      isActive: true,
      createdAt: Date.now(),
      adminId: userId,
      memberCount: 0,
    });
  },
});

export const getInstitutions = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("institutions")
      .filter((q) => q.eq(q.field("isActive"), true))
      .order("desc")
      .collect();
  },
});

export const getInstitutionByDomain = query({
  args: { domain: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("institutions")
      .withIndex("by_domain", (q) => q.eq("domain", args.domain))
      .first();
  },
});

export const joinInstitution = mutation({
  args: {
    institutionId: v.id("institutions"),
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const institution = await ctx.db.get(args.institutionId);
    if (!institution) throw new Error("Institution not found");

    // Verify email domain matches institution domain
    const emailDomain = args.email.split("@")[1];
    if (emailDomain !== institution.domain) {
      throw new Error("Email domain does not match institution domain");
    }

    // Check if user is already a member
    const existingMembership = await ctx.db
      .query("institutionMembers")
      .withIndex("by_user_institution", (q) => 
        q.eq("userId", userId).eq("institutionId", args.institutionId)
      )
      .first();

    if (existingMembership) {
      throw new Error("Already a member of this institution");
    }

    // Create membership
    const membershipId = await ctx.db.insert("institutionMembers", {
      userId,
      institutionId: args.institutionId,
      email: args.email,
      role: "member",
      status: "pending",
      joinedAt: Date.now(),
    });

    // Update institution member count
    await ctx.db.patch(args.institutionId, {
      memberCount: (institution.memberCount || 0) + 1,
    });

    return membershipId;
  },
});

export const getMyInstitution = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const membership = await ctx.db
      .query("institutionMembers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .first();

    if (!membership) return null;

    const institution = await ctx.db.get(membership.institutionId);
    return {
      ...institution,
      membership,
    };
  },
});

export const getInstitutionMembers = query({
  args: { institutionId: v.id("institutions") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    // Check if user is admin or institution admin
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const institution = await ctx.db.get(args.institutionId);
    
    if (profile?.role !== "admin" && institution?.adminId !== userId) {
      return [];
    }

    const members = await ctx.db
      .query("institutionMembers")
      .withIndex("by_institution", (q) => q.eq("institutionId", args.institutionId))
      .collect();

    // Get user profiles for each member
    const membersWithProfiles = await Promise.all(
      members.map(async (member) => {
        const userProfile = await ctx.db
          .query("profiles")
          .withIndex("by_user", (q) => q.eq("userId", member.userId))
          .unique();
        
        return {
          ...member,
          profile: userProfile,
        };
      })
    );

    return membersWithProfiles;
  },
});

export const approveMembership = mutation({
  args: { membershipId: v.id("institutionMembers") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const membership = await ctx.db.get(args.membershipId);
    if (!membership) throw new Error("Membership not found");

    const institution = await ctx.db.get(membership.institutionId);
    if (!institution) throw new Error("Institution not found");

    // Check if user is admin or institution admin
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (profile?.role !== "admin" && institution.adminId !== userId) {
      throw new Error("Not authorized");
    }

    await ctx.db.patch(args.membershipId, {
      status: "active",
    });

    return args.membershipId;
  },
});

export const createInstitutionalSubscription = mutation({
  args: {
    institutionId: v.id("institutions"),
    planType: v.union(v.literal("institutional_basic"), v.literal("institutional_premium")),
    maxUsers: v.number(),
    paymentId: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const institution = await ctx.db.get(args.institutionId);
    if (!institution) throw new Error("Institution not found");

    // Check if user is institution admin
    if (institution.adminId !== userId) {
      throw new Error("Not authorized");
    }

    const startDate = Date.now();
    const endDate = startDate + (365 * 24 * 60 * 60 * 1000); // 1 year

    return await ctx.db.insert("institutionalSubscriptions", {
      institutionId: args.institutionId,
      planType: args.planType,
      status: "active",
      startDate,
      endDate,
      maxUsers: args.maxUsers,
      currentUsers: 0,
      paymentId: args.paymentId,
      autoRenew: true,
    });
  },
});

export const getInstitutionalSubscription = query({
  args: { institutionId: v.id("institutions") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("institutionalSubscriptions")
      .withIndex("by_institution", (q) => q.eq("institutionId", args.institutionId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .first();
  },
});
