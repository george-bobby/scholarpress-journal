import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const submitManuscript = mutation({
  args: {
    title: v.string(),
    abstract: v.string(),
    keywords: v.array(v.string()),
    coAuthors: v.optional(v.array(v.string())),
    journalCategory: v.string(),
    manuscriptFileId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db.insert("manuscripts", {
      ...args,
      authorId: userId,
      status: "submitted",
      submissionDate: Date.now(),
      lastUpdated: Date.now(),
    });
  },
});

export const getMyManuscripts = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    return await ctx.db
      .query("manuscripts")
      .withIndex("by_author", (q) => q.eq("authorId", userId))
      .order("desc")
      .collect();
  },
});

export const updateManuscriptStatus = mutation({
  args: {
    manuscriptId: v.id("manuscripts"),
    status: v.union(
      v.literal("draft"),
      v.literal("submitted"),
      v.literal("under_review"),
      v.literal("revision_requested"),
      v.literal("accepted"),
      v.literal("rejected"),
      v.literal("published")
    ),
    reviewerComments: v.optional(v.string()),
    editorNotes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if user has editor/admin role
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (profile?.role !== "editor" && profile?.role !== "admin") {
      throw new Error("Not authorized to update manuscript status");
    }

    const { manuscriptId, ...updates } = args;
    await ctx.db.patch(manuscriptId, {
      ...updates,
      lastUpdated: Date.now(),
    });

    return manuscriptId;
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.storage.generateUploadUrl();
  },
});

export const getManuscriptsByStatus = query({
  args: {
    status: v.union(
      v.literal("submitted"),
      v.literal("under_review"),
      v.literal("revision_requested"),
      v.literal("accepted"),
      v.literal("rejected")
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    // Check if user has editor/admin role
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (profile?.role !== "editor" && profile?.role !== "admin") {
      return [];
    }

    return await ctx.db
      .query("manuscripts")
      .withIndex("by_status", (q) => q.eq("status", args.status))
      .order("desc")
      .collect();
  },
});
