import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const publishArticle = mutation({
  args: {
    title: v.string(),
    abstract: v.string(),
    keywords: v.array(v.string()),
    authors: v.array(v.string()),
    doi: v.optional(v.string()),
    journalName: v.string(),
    journalId: v.optional(v.id("journals")),
    volume: v.optional(v.string()),
    issue: v.optional(v.string()),
    pages: v.optional(v.string()),
    category: v.string(),
    pdfFileId: v.optional(v.id("_storage")),
    htmlContent: v.optional(v.string()),
    isOpenAccess: v.boolean(),
    price: v.optional(v.number()),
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
      throw new Error("Not authorized to publish articles");
    }

    const articleId = await ctx.db.insert("articles", {
      ...args,
      publishedDate: Date.now(),
      downloadCount: 0,
      citationCount: 0,
    });

    // Update journal article count if journalId is provided
    if (args.journalId) {
      const journal = await ctx.db.get(args.journalId);
      if (journal) {
        await ctx.db.patch(args.journalId, {
          articlesCount: (journal.articlesCount || 0) + 1,
        });
      }
    }

    return articleId;
  },
});

export const searchArticles = query({
  args: {
    searchTerm: v.optional(v.string()),
    category: v.optional(v.string()),
    journalName: v.optional(v.string()),
    isOpenAccess: v.optional(v.boolean()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 20;

    if (args.searchTerm) {
      let query = ctx.db
        .query("articles")
        .withSearchIndex("search_articles", (q) => q.search("title", args.searchTerm!));

      if (args.category) {
        query = query.filter((q) => q.eq(q.field("category"), args.category));
      }
      if (args.journalName) {
        query = query.filter((q) => q.eq(q.field("journalName"), args.journalName));
      }
      if (args.isOpenAccess !== undefined) {
        query = query.filter((q) => q.eq(q.field("isOpenAccess"), args.isOpenAccess));
      }

      return await query.take(limit);
    }

    let query = ctx.db.query("articles");

    if (args.category) {
      return await ctx.db
        .query("articles")
        .withIndex("by_category", (q) => q.eq("category", args.category!))
        .order("desc")
        .take(limit);
    } else if (args.isOpenAccess !== undefined) {
      return await ctx.db
        .query("articles")
        .withIndex("by_open_access", (q) => q.eq("isOpenAccess", args.isOpenAccess!))
        .order("desc")
        .take(limit);
    }

    return await ctx.db.query("articles").order("desc").take(limit);
  },
});

export const getArticleById = query({
  args: { id: v.id("articles") },
  handler: async (ctx, args) => {
    const article = await ctx.db.get(args.id);
    if (!article) return null;

    return article;
  },
});

export const incrementDownloadCount = mutation({
  args: { id: v.id("articles") },
  handler: async (ctx, args) => {
    const article = await ctx.db.get(args.id);
    if (!article) throw new Error("Article not found");

    await ctx.db.patch(args.id, {
      downloadCount: article.downloadCount + 1,
    });

    return article.downloadCount + 1;
  },
});

export const getRecentArticles = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit || 10;
    return await ctx.db
      .query("articles")
      .withIndex("by_published_date")
      .order("desc")
      .take(limit);
  },
});

export const getArticleCategories = query({
  args: {},
  handler: async (ctx) => {
    const articles = await ctx.db.query("articles").collect();
    const categories = [...new Set(articles.map(article => article.category))];
    return categories.sort();
  },
});

export const getJournalNames = query({
  args: {},
  handler: async (ctx) => {
    const articles = await ctx.db.query("articles").collect();
    const journals = [...new Set(articles.map(article => article.journalName))];
    return journals.sort();
  },
});

export const getPublishingStats = query({
  args: {},
  handler: async (ctx) => {
    const articles = await ctx.db.query("articles").collect();
    
    const totalArticles = articles.length;
    const openAccessCount = articles.filter(article => article.isOpenAccess).length;
    const totalDownloads = articles.reduce((sum, article) => sum + article.downloadCount, 0);
    const totalCitations = articles.reduce((sum, article) => sum + article.citationCount, 0);

    return {
      totalArticles,
      openAccessCount,
      totalDownloads,
      totalCitations,
    };
  },
});

export const checkArticleAccess = query({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    const article = await ctx.db.get(args.articleId);
    
    if (!article) return { hasAccess: false, reason: "Article not found" };
    if (article.isOpenAccess) return { hasAccess: true, reason: "Open access" };
    if (!userId) return { hasAccess: false, reason: "Login required" };

    // Check if user has purchased this article
    const purchases = await ctx.db
      .query("purchases")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("articleId"), args.articleId))
      .collect();
    
    const purchase = purchases.length > 0 ? purchases[0] : null;

    if (purchase) return { hasAccess: true, reason: "Previously purchased" };

    // Check if user has active subscription
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .filter((q) => q.gt(q.field("endDate"), Date.now()))
      .first();

    if (subscription) return { hasAccess: true, reason: "Active subscription" };

    return { hasAccess: false, reason: "Payment required", price: article.price };
  },
});
