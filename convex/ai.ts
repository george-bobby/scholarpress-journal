"use node";

import { action } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api } from "./_generated/api";

export const generateAbstract = action({
  args: {
    title: v.string(),
    keywords: v.array(v.string()),
    content: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Generate a professional academic abstract for a research paper with the following details:
              
Title: ${args.title}
Keywords: ${args.keywords.join(", ")}
${args.content ? `Content outline: ${args.content}` : ""}

Please write a concise, informative abstract (150-250 words) that includes:
1. Background/context
2. Objective/purpose
3. Methods (if applicable)
4. Key findings/results
5. Conclusions/implications

Make it suitable for academic publication.`
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 1024,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate abstract");
      }

      const data = await response.json();
      const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!generatedText) {
        throw new Error("No content generated");
      }

      return { success: true, abstract: generatedText };
    } catch (error) {
      console.error("AI generation error:", error);
      return { success: false, error: "Failed to generate abstract" };
    }
  },
});

export const improveWriting = action({
  args: {
    text: v.string(),
    type: v.union(v.literal("abstract"), v.literal("introduction"), v.literal("conclusion"), v.literal("general")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    try {
      const prompts = {
        abstract: "Improve this academic abstract for clarity, conciseness, and professional tone:",
        introduction: "Enhance this introduction section for better flow, clarity, and academic rigor:",
        conclusion: "Refine this conclusion to be more impactful and clearly summarize key findings:",
        general: "Improve this academic text for clarity, grammar, and professional tone:",
      };

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `${prompts[args.type]}

Original text:
${args.text}

Please provide an improved version that:
1. Maintains the original meaning and key points
2. Improves clarity and readability
3. Uses appropriate academic language
4. Fixes any grammatical issues
5. Enhances overall flow and structure

Return only the improved text without additional commentary.`
            }]
          }],
          generationConfig: {
            temperature: 0.3,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2048,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to improve text");
      }

      const data = await response.json();
      const improvedText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!improvedText) {
        throw new Error("No improved text generated");
      }

      return { success: true, improvedText };
    } catch (error) {
      console.error("AI improvement error:", error);
      return { success: false, error: "Failed to improve text" };
    }
  },
});

export const generateKeywords = action({
  args: {
    title: v.string(),
    abstract: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Generate 8-12 relevant academic keywords for this research paper:

Title: ${args.title}
Abstract: ${args.abstract}

Please provide keywords that are:
1. Specific and relevant to the research topic
2. Commonly used in academic literature
3. Useful for indexing and searchability
4. A mix of broad and specific terms

Return only the keywords as a comma-separated list, no additional text.`
            }]
          }],
          generationConfig: {
            temperature: 0.5,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 256,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate keywords");
      }

      const data = await response.json();
      const keywordsText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!keywordsText) {
        throw new Error("No keywords generated");
      }

      const keywords = keywordsText
        .split(",")
        .map((k: string) => k.trim())
        .filter((k: string) => k.length > 0)
        .slice(0, 12);

      return { success: true, keywords };
    } catch (error) {
      console.error("AI keyword generation error:", error);
      return { success: false, error: "Failed to generate keywords" };
    }
  },
});

export const smartSearch = action({
  args: {
    query: v.string(),
    context: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<any> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    try {
      // First, enhance the search query using AI
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Enhance this academic search query to find more relevant research papers:

Original query: ${args.query}
${args.context ? `Context: ${args.context}` : ""}

Please provide:
1. 3-5 enhanced search terms or phrases
2. Related academic keywords
3. Alternative terminology that might be used in academic literature

Format as JSON with keys: "enhancedTerms", "keywords", "alternatives"`
            }]
          }],
          generationConfig: {
            temperature: 0.4,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 512,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to enhance search");
      }

      const data = await response.json();
      const enhancedSearchText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!enhancedSearchText) {
        throw new Error("No enhanced search generated");
      }

      // Try to parse JSON, fallback to simple text processing
      let searchEnhancements;
      try {
        searchEnhancements = JSON.parse(enhancedSearchText);
      } catch {
        // Fallback: extract terms from text
        const terms = enhancedSearchText
          .split(/[,\n]/)
          .map((t: string) => t.trim())
          .filter((t: string) => t.length > 0)
          .slice(0, 10);
        
        searchEnhancements = {
          enhancedTerms: terms.slice(0, 5),
          keywords: terms.slice(5, 8),
          alternatives: terms.slice(8, 10),
        };
      }

      // Now search articles using enhanced terms
      const allTerms = [
        args.query,
        ...(searchEnhancements.enhancedTerms || []),
        ...(searchEnhancements.keywords || []),
        ...(searchEnhancements.alternatives || []),
      ];

      // Use the first few terms for actual search
      const searchResults: any = await ctx.runQuery(api.articles.searchArticles, {
        searchTerm: allTerms.slice(0, 3).join(" "),
        limit: 20,
      });

      return {
        success: true,
        results: searchResults,
        enhancements: searchEnhancements,
        searchTermsUsed: allTerms.slice(0, 3),
      };
    } catch (error) {
      console.error("Smart search error:", error);
      return { success: false, error: "Failed to perform smart search" };
    }
  },
});

export const generateReviewSuggestions = action({
  args: {
    manuscriptTitle: v.string(),
    manuscriptAbstract: v.string(),
    keywords: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if user is editor/admin
    const profile = await ctx.runQuery(api.profiles.getCurrentProfile);
    if (profile?.role !== "editor" && profile?.role !== "admin") {
      throw new Error("Not authorized");
    }

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Based on this manuscript, suggest key areas that reviewers should focus on:

Title: ${args.manuscriptTitle}
Abstract: ${args.manuscriptAbstract}
Keywords: ${args.keywords.join(", ")}

Please provide:
1. 5-7 specific review criteria relevant to this research
2. Key questions reviewers should ask
3. Potential concerns or areas that need careful evaluation
4. Suggested expertise areas for ideal reviewers

Format as structured text with clear sections.`
            }]
          }],
          generationConfig: {
            temperature: 0.6,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 1024,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate review suggestions");
      }

      const data = await response.json();
      const suggestions = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!suggestions) {
        throw new Error("No suggestions generated");
      }

      return { success: true, suggestions };
    } catch (error) {
      console.error("Review suggestions error:", error);
      return { success: false, error: "Failed to generate review suggestions" };
    }
  },
});
