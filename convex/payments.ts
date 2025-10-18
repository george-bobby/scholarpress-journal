import { mutation, action } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const createRazorpayOrder = action({
  args: {
    amount: v.number(),
    currency: v.string(),
    receipt: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      const response = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Basic ${Buffer.from(`${process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64")}`,
        },
        body: JSON.stringify({
          amount: args.amount,
          currency: args.currency,
          receipt: args.receipt,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create Razorpay order");
      }

      const order = await response.json();
      return { success: true, order };
    } catch (error) {
      return { success: false, error: "Failed to create payment order" };
    }
  },
});

export const verifyRazorpayPayment = action({
  args: {
    razorpay_order_id: v.string(),
    razorpay_payment_id: v.string(),
    razorpay_signature: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      const crypto = require("crypto");
      const expectedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
        .update(`${args.razorpay_order_id}|${args.razorpay_payment_id}`)
        .digest("hex");

      if (expectedSignature === args.razorpay_signature) {
        return { success: true, verified: true };
      } else {
        return { success: false, error: "Payment verification failed" };
      }
    } catch (error) {
      return { success: false, error: "Payment verification error" };
    }
  },
});

export const createSubscriptionOrder = action({
  args: {
    planId: v.string(),
    customerEmail: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      const response = await fetch("https://api.razorpay.com/v1/subscriptions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Basic ${Buffer.from(`${process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64")}`,
        },
        body: JSON.stringify({
          plan_id: args.planId,
          customer_notify: 1,
          total_count: 12, // 12 months
          notes: {
            customer_email: args.customerEmail,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create subscription");
      }

      const subscription = await response.json();
      return { success: true, subscription };
    } catch (error) {
      return { success: false, error: "Failed to create subscription" };
    }
  },
});

export const recordPayment = mutation({
  args: {
    type: v.union(v.literal("article"), v.literal("subscription")),
    amount: v.number(),
    currency: v.string(),
    razorpayOrderId: v.string(),
    razorpayPaymentId: v.string(),
    articleId: v.optional(v.id("articles")),
    subscriptionType: v.optional(v.union(v.literal("individual"), v.literal("institutional"))),
    accessLevel: v.optional(v.union(v.literal("basic"), v.literal("premium"), v.literal("full"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    if (args.type === "article" && args.articleId) {
      // Record article purchase
      return await ctx.db.insert("purchases", {
        userId,
        articleId: args.articleId,
        amount: args.amount,
        currency: args.currency,
        paymentId: args.razorpayPaymentId,
        purchaseDate: Date.now(),
      });
    } else if (args.type === "subscription" && args.subscriptionType && args.accessLevel) {
      // Record subscription
      const now = Date.now();
      const endDate = now + (365 * 24 * 60 * 60 * 1000); // 1 year

      return await ctx.db.insert("subscriptions", {
        userId,
        planType: args.subscriptionType as any,
        status: "active",
        startDate: now,
        endDate,
        autoRenew: true,
        paymentId: args.razorpayPaymentId,
      });
    }

    throw new Error("Invalid payment type");
  },
});
