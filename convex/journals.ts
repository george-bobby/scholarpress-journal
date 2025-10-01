import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const getAllJournals = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("journals").order("desc").collect();
  },
});

export const searchJournals = query({
  args: {
    searchTerm: v.optional(v.string()),
    category: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.searchTerm) {
      return await ctx.db
        .query("journals")
        .withSearchIndex("search_journals", (q) => q.search("name", args.searchTerm!))
        .collect();
    }

    if (args.category) {
      return await ctx.db
        .query("journals")
        .withIndex("by_category", (q) => q.eq("category", args.category!))
        .order("desc")
        .collect();
    }

    return await ctx.db.query("journals").order("desc").collect();
  },
});

export const getJournalCategories = query({
  args: {},
  handler: async (ctx) => {
    const journals = await ctx.db.query("journals").collect();
    const categories = [...new Set(journals.map(journal => journal.category))];
    return categories.sort();
  },
});

export const createJournal = mutation({
  args: {
    name: v.string(),
    description: v.string(),
    category: v.string(),
    publisher: v.string(),
    issn: v.string(),
    impactFactor: v.optional(v.number()),
    openAccess: v.boolean(),
    subjects: v.optional(v.array(v.string())),
    website: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("journals", {
      ...args,
      isActive: true,
      articlesCount: 0,
    });
  },
});
