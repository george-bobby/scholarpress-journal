import { query, mutation, action } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api } from "./_generated/api";

export const getSubscriptionPlans = query({
  args: {},
  handler: async () => {
    return [
      {
        id: "free",
        name: "Free",
        price: 0,
        features: [
          "Access to open access articles",
          "Basic search functionality",
          "5 bookmarks",
        ],
        limits: {
          bookmarks: 5,
          downloads: 0,
        },
      },
      {
        id: "basic",
        name: "Basic",
        price: 999, // ₹9.99 in paise
        features: [
          "Access to all articles",
          "Advanced search with AI",
          "Unlimited bookmarks",
          "10 article downloads per month",
        ],
        limits: {
          bookmarks: -1,
          downloads: 10,
        },
      },
      {
        id: "premium",
        name: "Premium",
        price: 1999, // ₹19.99 in paise
        features: [
          "Everything in Basic",
          "Unlimited article downloads",
          "Priority customer support",
          "Early access to new features",
        ],
        limits: {
          bookmarks: -1,
          downloads: -1,
        },
      },
      {
        id: "institutional",
        name: "Institutional",
        price: 9999, // ₹99.99 in paise
        features: [
          "Everything in Premium",
          "Multi-user access",
          "Custom integrations",
          "Dedicated account manager",
        ],
        limits: {
          bookmarks: -1,
          downloads: -1,
        },
      },
    ];
  },
});

export const getCurrentSubscription = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .first();

    return subscription;
  },
});

export const createSubscription = mutation({
  args: {
    planType: v.union(
      v.literal("basic"),
      v.literal("premium"),
      v.literal("institutional")
    ),
    paymentId: v.string(),
    razorpaySubscriptionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Cancel existing active subscription
    const existingSubscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .first();

    if (existingSubscription) {
      await ctx.db.patch(existingSubscription._id, {
        status: "cancelled",
      });
    }

    const startDate = Date.now();
    const endDate = startDate + (30 * 24 * 60 * 60 * 1000); // 30 days

    return await ctx.db.insert("subscriptions", {
      userId,
      planType: args.planType,
      status: "active",
      startDate,
      endDate,
      autoRenew: true,
      paymentId: args.paymentId,
      razorpaySubscriptionId: args.razorpaySubscriptionId,
    });
  },
});

export const cancelSubscription = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .first();

    if (!subscription) {
      throw new Error("No active subscription found");
    }

    await ctx.db.patch(subscription._id, {
      status: "cancelled",
      autoRenew: false,
    });

    return subscription._id;
  },
});

export const purchaseArticle = mutation({
  args: {
    articleId: v.id("articles"),
    paymentId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const article = await ctx.db.get(args.articleId);
    if (!article) throw new Error("Article not found");

    if (article.isOpenAccess) {
      throw new Error("Article is open access");
    }

    // Check if user already has access
    const existingAccess = await ctx.db
      .query("articleAccess")
      .withIndex("by_user_article", (q) => 
        q.eq("userId", userId).eq("articleId", args.articleId)
      )
      .first();

    if (existingAccess) {
      throw new Error("User already has access to this article");
    }

    // Grant access
    await ctx.db.insert("articleAccess", {
      userId,
      articleId: args.articleId,
      accessType: "purchase",
      grantedDate: Date.now(),
    });

    // Record payment
    if (args.paymentId) {
      await ctx.db.insert("payments", {
        userId,
        amount: article.price || 0,
        currency: "INR",
        type: "article_purchase",
        status: "completed",
        razorpayPaymentId: args.paymentId,
        articleId: args.articleId,
        createdAt: Date.now(),
        completedAt: Date.now(),
      });
    }

    return args.articleId;
  },
});

export const checkSubscriptionAccess = query({
  args: { feature: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return { hasAccess: false, reason: "Not authenticated" };

    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .first();

    if (!subscription) {
      return { hasAccess: false, reason: "No active subscription" };
    }

    // Check if subscription is expired
    if (subscription.endDate < Date.now()) {
      return { hasAccess: false, reason: "Subscription expired" };
    }

    return { hasAccess: true, planType: subscription.planType };
  },
});

export const processSubscriptionRenewal = action({
  args: {},
  handler: async (ctx) => {
    // Get subscriptions expiring in the next 7 days
    const sevenDaysFromNow = Date.now() + (7 * 24 * 60 * 60 * 1000);
    
    const expiringSubscriptions = await ctx.runQuery(api.subscriptions.getExpiringSubscriptions, {
      beforeDate: sevenDaysFromNow,
    });

    for (const subscription of expiringSubscriptions) {
      // Send renewal reminder notification
      await ctx.runMutation(api.notifications.createNotification, {
        userId: subscription.userId,
        type: "subscription_expiry",
        title: "Subscription Expiring Soon",
        message: `Your ${subscription.planType} subscription expires in 7 days. Renew now to continue enjoying premium features.`,
        relatedId: subscription._id,
      });
    }
  },
});

export const getExpiringSubscriptions = query({
  args: { beforeDate: v.number() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("subscriptions")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .filter((q) => q.lt(q.field("endDate"), args.beforeDate))
      .collect();
  },
});
