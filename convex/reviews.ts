import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const assignReviewer = mutation({
  args: {
    manuscriptId: v.id("manuscripts"),
    reviewerId: v.id("users"),
    dueDate: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if user is editor/admin
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (profile?.role !== "editor" && profile?.role !== "admin") {
      throw new Error("Not authorized");
    }

    // Check if reviewer is already assigned
    const existingReview = await ctx.db
      .query("reviews")
      .withIndex("by_manuscript", (q) => q.eq("manuscriptId", args.manuscriptId))
      .filter((q) => q.eq(q.field("reviewerId"), args.reviewerId))
      .first();

    if (existingReview) {
      throw new Error("Reviewer already assigned to this manuscript");
    }

    const reviewId = await ctx.db.insert("reviews", {
      manuscriptId: args.manuscriptId,
      reviewerId: args.reviewerId,
      assignedDate: Date.now(),
      dueDate: args.dueDate,
      status: "assigned",
    });

    // Create notification for reviewer
    await ctx.db.insert("notifications", {
      userId: args.reviewerId,
      type: "review_assigned",
      title: "New Review Assignment",
      message: "You have been assigned a new manuscript to review",
      isRead: false,
      createdAt: Date.now(),
      relatedId: args.manuscriptId,
    });

    return reviewId;
  },
});

export const getMyReviews = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const reviews = await ctx.db
      .query("reviews")
      .withIndex("by_reviewer", (q) => q.eq("reviewerId", userId))
      .order("desc")
      .collect();

    // Get manuscript details for each review
    const reviewsWithManuscripts = await Promise.all(
      reviews.map(async (review) => {
        const manuscript = await ctx.db.get(review.manuscriptId);
        return {
          ...review,
          manuscript,
        };
      })
    );

    return reviewsWithManuscripts;
  },
});

export const submitReview = mutation({
  args: {
    reviewId: v.id("reviews"),
    recommendation: v.union(
      v.literal("accept"),
      v.literal("minor_revision"),
      v.literal("major_revision"),
      v.literal("reject")
    ),
    comments: v.string(),
    confidentialComments: v.optional(v.string()),
    rating: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const review = await ctx.db.get(args.reviewId);
    if (!review || review.reviewerId !== userId) {
      throw new Error("Review not found or not authorized");
    }

    await ctx.db.patch(args.reviewId, {
      recommendation: args.recommendation,
      comments: args.comments,
      confidentialComments: args.confidentialComments,
      rating: args.rating,
      status: "completed",
      completedDate: Date.now(),
    });

    // Update manuscript status
    await ctx.db.patch(review.manuscriptId, {
      status: "under_review",
      lastUpdated: Date.now(),
    });

    return args.reviewId;
  },
});

export const getManuscriptReviews = query({
  args: { manuscriptId: v.id("manuscripts") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    // Check if user is editor/admin or manuscript author
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const manuscript = await ctx.db.get(args.manuscriptId);
    
    if (
      profile?.role !== "editor" && 
      profile?.role !== "admin" && 
      manuscript?.authorId !== userId
    ) {
      return [];
    }

    const reviews = await ctx.db
      .query("reviews")
      .withIndex("by_manuscript", (q) => q.eq("manuscriptId", args.manuscriptId))
      .collect();

    // Get reviewer details
    const reviewsWithReviewers = await Promise.all(
      reviews.map(async (review) => {
        const reviewer = await ctx.db.get(review.reviewerId);
        const reviewerProfile = await ctx.db
          .query("profiles")
          .withIndex("by_user", (q) => q.eq("userId", review.reviewerId))
          .unique();
        
        return {
          ...review,
          reviewer: reviewerProfile,
        };
      })
    );

    return reviewsWithReviewers;
  },
});

export const getAvailableReviewers = query({
  args: { category: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    // Check if user is editor/admin
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (profile?.role !== "editor" && profile?.role !== "admin") {
      return [];
    }

    // Get all reviewers
    const reviewers = await ctx.db
      .query("profiles")
      .withIndex("by_role", (q) => q.eq("role", "reviewer"))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    // Filter by expertise if available
    return reviewers.filter(reviewer => 
      !reviewer.expertise || 
      reviewer.expertise.some(exp => 
        exp.toLowerCase().includes(args.category.toLowerCase())
      )
    );
  },
});
