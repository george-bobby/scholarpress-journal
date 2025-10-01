import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const addBookmark = mutation({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if bookmark already exists
    const existingBookmarks = await ctx.db
      .query("bookmarks")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("articleId"), args.articleId))
      .collect();
    
    const existing = existingBookmarks.length > 0 ? existingBookmarks[0] : null;

    if (existing) throw new Error("Article already bookmarked");

    return await ctx.db.insert("bookmarks", {
      userId,
      articleId: args.articleId,
      savedDate: Date.now(),
    });
  },
});

export const removeBookmark = mutation({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const bookmarks = await ctx.db
      .query("bookmarks")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("articleId"), args.articleId))
      .collect();
    
    const bookmark = bookmarks.length > 0 ? bookmarks[0] : null;

    if (!bookmark) throw new Error("Bookmark not found");

    await ctx.db.delete(bookmark._id);
    return bookmark._id;
  },
});

export const getMyBookmarks = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const bookmarks = await ctx.db
      .query("bookmarks")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    // Get article details for each bookmark
    const articles = await Promise.all(
      bookmarks.map(async (bookmark) => {
        const article = await ctx.db.get(bookmark.articleId);
        return { ...bookmark, article };
      })
    );

    return articles.filter(item => item.article !== null);
  },
});

export const isBookmarked = query({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return false;

    const bookmarks = await ctx.db
      .query("bookmarks")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("articleId"), args.articleId))
      .collect();

    return bookmarks.length > 0;
  },
});
