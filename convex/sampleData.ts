import { mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Sample data seeding function (for demo purposes)
export const seedSampleData = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if user has admin/editor role
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (profile?.role !== "editor" && profile?.role !== "admin") {
      throw new Error("Not authorized to seed data");
    }

    // Create sample journals first
    const sampleJournals = [
      {
        name: "Journal of Climate Technology",
        description: "Leading research in climate science and environmental technology applications",
        category: "Environmental Science",
        publisher: "Academic Press International",
        issn: "2589-0042",
        impactFactor: 4.2,
        openAccess: true,
        subjects: ["Climate Science", "Environmental Technology", "Sustainability"],
        website: "https://example.com/jct",
      },
      {
        name: "Nature Biotechnology Review",
        description: "Cutting-edge research in biotechnology and genetic engineering",
        category: "Biology",
        publisher: "Nature Publishing Group",
        issn: "1087-0156",
        impactFactor: 8.5,
        openAccess: false,
        subjects: ["Biotechnology", "Genetics", "Molecular Biology"],
        website: "https://example.com/nbr",
      },
      {
        name: "Physical Review Quantum",
        description: "Quantum physics and quantum computing research",
        category: "Physics",
        publisher: "American Physical Society",
        issn: "2691-3399",
        impactFactor: 6.1,
        openAccess: true,
        subjects: ["Quantum Physics", "Quantum Computing", "Theoretical Physics"],
        website: "https://example.com/prq",
      },
    ];

    const journalIds = [];
    for (const journal of sampleJournals) {
      const journalId = await ctx.db.insert("journals", {
        ...journal,
        isActive: true,
        articlesCount: 0,
      });
      journalIds.push(journalId);
    }

    // Create sample articles
    const sampleArticles = [
      {
        title: "Machine Learning Applications in Climate Science",
        abstract: "This paper explores the use of machine learning algorithms to predict climate patterns and analyze environmental data. We present novel approaches using deep neural networks to process satellite imagery and weather station data, achieving 95% accuracy in temperature prediction models.",
        keywords: ["machine learning", "climate science", "deep learning", "environmental data"],
        authors: ["Dr. Sarah Johnson", "Prof. Michael Chen", "Dr. Emily Rodriguez"],
        journalName: "Journal of Climate Technology",
        journalId: journalIds[0],
        volume: "15",
        issue: "3",
        pages: "45-67",
        category: "Computer Science",
        isOpenAccess: true,
        downloadCount: 234,
        citationCount: 12,
      },
      {
        title: "CRISPR Gene Editing: Recent Advances and Therapeutic Applications",
        abstract: "Recent developments in CRISPR-Cas9 technology have opened new possibilities for treating genetic disorders. This review examines the latest therapeutic applications, safety considerations, and regulatory challenges in clinical implementation of gene editing technologies.",
        keywords: ["CRISPR", "gene editing", "therapeutics", "genetic disorders"],
        authors: ["Dr. James Wilson", "Prof. Lisa Zhang", "Dr. Robert Kumar"],
        journalName: "Nature Biotechnology Review",
        journalId: journalIds[1],
        volume: "28",
        issue: "7",
        pages: "112-128",
        category: "Biology",
        isOpenAccess: false,
        price: 2999, // $29.99
        downloadCount: 567,
        citationCount: 45,
      },
      {
        title: "Quantum Computing Algorithms for Optimization Problems",
        abstract: "We present new quantum algorithms for solving complex optimization problems that are intractable for classical computers. Our approach demonstrates exponential speedup for certain classes of NP-hard problems using variational quantum eigensolvers.",
        keywords: ["quantum computing", "optimization", "algorithms", "quantum supremacy"],
        authors: ["Prof. David Kim", "Dr. Anna Petrov", "Dr. Carlos Martinez"],
        journalName: "Physical Review Quantum",
        journalId: journalIds[2],
        volume: "4",
        issue: "2",
        pages: "78-95",
        category: "Physics",
        isOpenAccess: true,
        downloadCount: 189,
        citationCount: 23,
      },
    ];

    const insertedArticles = [];
    for (const article of sampleArticles) {
      const articleId = await ctx.db.insert("articles", {
        ...article,
        publishedDate: Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000, // Random date within last year
        doi: `10.1000/sample.${Math.random().toString(36).substr(2, 9)}`,
      });
      insertedArticles.push(articleId);
    }

    // Update journal article counts
    for (let i = 0; i < journalIds.length; i++) {
      const journal = await ctx.db.get(journalIds[i]);
      if (journal) {
        await ctx.db.patch(journalIds[i], {
          articlesCount: (journal.articlesCount || 0) + 1,
        });
      }
    }

    return { journals: journalIds, articles: insertedArticles };
  },
});
