import { action } from "./_generated/server";
import { v } from "convex/values";

// ORCID Integration
export const validateOrcidId = action({
  args: { orcidId: v.string() },
  handler: async (ctx, args) => {
    try {
      const response = await fetch(`https://pub.orcid.org/v3.0/${args.orcidId}/person`, {
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        return { valid: false, error: "Invalid ORCID ID" };
      }

      const data = await response.json();
      return {
        valid: true,
        name: data.name?.['given-names']?.value + ' ' + data.name?.['family-name']?.value,
        affiliation: data['employment-summary']?.['employment-summary']?.[0]?.organization?.name,
      };
    } catch (error) {
      return { valid: false, error: "Failed to validate ORCID ID" };
    }
  },
});

// DOI Integration
export const validateDoi = action({
  args: { doi: v.string() },
  handler: async (ctx, args) => {
    try {
      const response = await fetch(`https://api.crossref.org/works/${args.doi}`, {
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        return { valid: false, error: "Invalid DOI" };
      }

      const data = await response.json();
      const work = data.message;

      return {
        valid: true,
        title: work.title?.[0],
        authors: work.author?.map((author: any) => `${author.given} ${author.family}`),
        journal: work['container-title']?.[0],
        publishedDate: work.published?.['date-parts']?.[0],
        url: work.URL,
      };
    } catch (error) {
      return { valid: false, error: "Failed to validate DOI" };
    }
  },
});

// Google Scholar Integration (Note: Google Scholar doesn't have an official API)
export const searchGoogleScholar = action({
  args: { 
    query: v.string(),
    authorName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // This is a placeholder for Google Scholar integration
    // In a real implementation, you would use a service like SerpAPI or ScrapingBee
    // that provides Google Scholar search capabilities
    
    try {
      // Example using a hypothetical Google Scholar API service
      const searchParams = new URLSearchParams({
        q: args.query,
        ...(args.authorName && { author: args.authorName }),
      });

      // This would be replaced with actual API call to a Google Scholar service
      return {
        success: true,
        results: [
          {
            title: "Sample Research Paper",
            authors: ["Dr. John Doe", "Dr. Jane Smith"],
            citations: 42,
            year: 2023,
            venue: "Journal of Computer Science",
            url: "https://scholar.google.com/citations?view_op=view_citation&hl=en&user=example",
          }
        ],
        message: "Google Scholar integration requires a third-party service for production use"
      };
    } catch (error) {
      return { success: false, error: "Google Scholar search failed" };
    }
  },
});

// Crossref Integration for metadata
export const getCrossrefMetadata = action({
  args: { doi: v.string() },
  handler: async (ctx, args) => {
    try {
      const response = await fetch(`https://api.crossref.org/works/${args.doi}`, {
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        return { success: false, error: "DOI not found in Crossref" };
      }

      const data = await response.json();
      const work = data.message;

      return {
        success: true,
        metadata: {
          title: work.title?.[0],
          authors: work.author?.map((author: any) => ({
            given: author.given,
            family: author.family,
            orcid: author.ORCID,
          })),
          journal: work['container-title']?.[0],
          volume: work.volume,
          issue: work.issue,
          pages: work.page,
          publishedDate: work.published?.['date-parts']?.[0],
          doi: work.DOI,
          url: work.URL,
          abstract: work.abstract,
          references: work.reference?.length || 0,
          citedBy: work['is-referenced-by-count'] || 0,
        },
      };
    } catch (error) {
      return { success: false, error: "Failed to fetch Crossref metadata" };
    }
  },
});
