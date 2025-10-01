import { useState, useEffect } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ArticleCard } from "./ArticleCard";
import { toast } from "sonner";

export function BrowsePage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedAccess, setSelectedAccess] = useState<"all" | "open" | "paid">("all");
  const [aiSearchQuery, setAiSearchQuery] = useState("");
  const [isAiSearching, setIsAiSearching] = useState(false);

  // Get search term from URL hash
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith("#search=")) {
      const term = decodeURIComponent(hash.replace("#search=", ""));
      setSearchTerm(term);
    }
  }, []);

  const articles = useQuery(api.articles.searchArticles, {
    searchTerm: searchTerm || undefined,
    category: selectedCategory || undefined,
    isOpenAccess: selectedAccess === "open" ? true : selectedAccess === "paid" ? false : undefined,
    limit: 50,
  });

  const categories = useQuery(api.articles.getArticleCategories);
  const aiSearch = useAction(api.ai.smartSearch);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  const handleAiSearch = async () => {
    if (!aiSearchQuery.trim()) return;
    
    setIsAiSearching(true);
    try {
      const results = await aiSearch({ query: aiSearchQuery });
      if (results.success) {
        setSearchTerm(results.searchTerm || aiSearchQuery);
        toast.success("AI search completed!");
      } else {
        toast.error(results.error || "AI search failed");
      }
    } catch (error) {
      toast.error("AI search failed");
    } finally {
      setIsAiSearching(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Browse Articles</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Discover cutting-edge research across all disciplines
          </p>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="space-y-6">
            {/* Regular Search */}
            <form onSubmit={handleSearch}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Search Articles
                  </label>
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by title, authors, keywords..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition-colors"
                  >
                    Search
                  </button>
                </div>
              </div>
            </form>

            {/* AI Search */}
            <div className="border-t pt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                AI-Powered Search
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiSearchQuery}
                  onChange={(e) => setAiSearchQuery(e.target.value)}
                  placeholder="Describe what you're looking for in natural language..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <button
                  onClick={handleAiSearch}
                  disabled={isAiSearching || !aiSearchQuery.trim()}
                  className="px-6 py-2 bg-purple-600 text-white font-medium rounded-md hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isAiSearching ? "Searching..." : "AI Search"}
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Categories</option>
                  {categories?.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Access Type
                </label>
                <select
                  value={selectedAccess}
                  onChange={(e) => setSelectedAccess(e.target.value as "all" | "open" | "paid")}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Articles</option>
                  <option value="open">Open Access Only</option>
                  <option value="paid">Paid Access Only</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            {articles ? `${articles.length} Articles Found` : "Loading..."}
          </h2>
        </div>

        {articles === undefined ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : articles.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📚</div>
            <p className="text-gray-600 text-lg mb-4">No articles found matching your criteria.</p>
            <p className="text-gray-500">Try adjusting your search terms or filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {articles.map((article) => (
              <ArticleCard key={article._id} article={article} showBookmark />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
