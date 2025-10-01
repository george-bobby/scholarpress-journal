import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ArticleCard } from "./ArticleCard";
import { JournalCard } from "./JournalCard";

export function HomePage() {
  const [searchTerm, setSearchTerm] = useState("");
  const recentArticles = useQuery(api.articles.getRecentArticles, { limit: 6 });
  const journals = useQuery(api.journals.getAllJournals);
  const stats = useQuery(api.articles.getPublishingStats);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      // Navigate to browse page with search term
      window.location.hash = `#search=${encodeURIComponent(searchTerm)}`;
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section with Centered Search */}
      <section className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="max-w-7xl mx-auto px-4 py-20">
          <div className="text-center">
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              Advancing Research,
              <span className="block text-blue-200">Sharing Knowledge</span>
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-blue-100 max-w-3xl mx-auto">
              ScholarPress is the premier platform for scholarly publishing, connecting researchers worldwide 
              with cutting-edge research and facilitating seamless manuscript submission and peer review.
            </p>
            
            {/* Centered Search Bar */}
            <div className="max-w-2xl mx-auto mb-8">
              <form onSubmit={handleSearch} className="relative">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search articles, authors, keywords..."
                  className="w-full px-6 py-4 text-lg text-gray-900 bg-white rounded-full shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-300 pr-16"
                />
                <button
                  type="submit"
                  className="absolute right-2 top-2 bottom-2 px-6 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors font-medium"
                >
                  Search
                </button>
              </form>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                onClick={() => window.location.hash = "#browse"}
                className="px-8 py-4 bg-white text-blue-600 font-semibold rounded-lg hover:bg-blue-50 transition-colors shadow-lg"
              >
                Browse Articles
              </button>
              <button 
                onClick={() => window.location.hash = "#submit"}
                className="px-8 py-4 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-400 transition-colors border-2 border-blue-400"
              >
                Submit Research
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div className="p-6">
              <div className="text-4xl font-bold text-blue-600 mb-2">
                {stats?.totalArticles || 0}
              </div>
              <div className="text-gray-600 font-medium">Published Articles</div>
            </div>
            <div className="p-6">
              <div className="text-4xl font-bold text-green-600 mb-2">
                {stats?.openAccessCount || 0}
              </div>
              <div className="text-gray-600 font-medium">Open Access</div>
            </div>
            <div className="p-6">
              <div className="text-4xl font-bold text-purple-600 mb-2">
                {stats?.totalDownloads || 0}
              </div>
              <div className="text-gray-600 font-medium">Total Downloads</div>
            </div>
            <div className="p-6">
              <div className="text-4xl font-bold text-orange-600 mb-2">
                {stats?.totalCitations || 0}
              </div>
              <div className="text-gray-600 font-medium">Citations</div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Journals */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Featured Journals</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Discover our prestigious collection of peer-reviewed journals spanning multiple disciplines
            </p>
          </div>
          
          {journals === undefined ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            </div>
          ) : journals.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600">No journals available yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {journals.slice(0, 6).map((journal) => (
                <JournalCard key={journal._id} journal={journal} />
              ))}
            </div>
          )}
          
          <div className="text-center">
            <button 
              onClick={() => window.location.hash = "#journals"}
              className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
            >
              View All Journals
            </button>
          </div>
        </div>
      </section>

      {/* Recent Publications */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Latest Publications</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Stay up-to-date with the most recent research publications across all disciplines
            </p>
          </div>
          
          {recentArticles === undefined ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            </div>
          ) : recentArticles.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600">No articles published yet.</p>
            </div>
          ) : (
            <div className="space-y-6 mb-8">
              {recentArticles.map((article) => (
                <ArticleCard key={article._id} article={article} />
              ))}
            </div>
          )}
          
          <div className="text-center">
            <button 
              onClick={() => window.location.hash = "#browse"}
              className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
            >
              Browse All Articles
            </button>
          </div>
        </div>
      </section>

      {/* Integration Partners */}
      <section className="py-16 bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Integrated with Leading Platforms</h2>
            <p className="text-lg text-gray-300 max-w-2xl mx-auto">
              Seamlessly connected with major research and academic platforms
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 items-center">
            <div className="text-center p-6 bg-gray-800 rounded-lg">
              <div className="text-2xl font-bold text-green-400 mb-2">ORCID</div>
              <p className="text-sm text-gray-400">Researcher Identity</p>
            </div>
            <div className="text-center p-6 bg-gray-800 rounded-lg">
              <div className="text-2xl font-bold text-blue-400 mb-2">DOI.org</div>
              <p className="text-sm text-gray-400">Digital Object Identifier</p>
            </div>
            <div className="text-center p-6 bg-gray-800 rounded-lg">
              <div className="text-2xl font-bold text-red-400 mb-2">Google Scholar</div>
              <p className="text-sm text-gray-400">Citation Tracking</p>
            </div>
            <div className="text-center p-6 bg-gray-800 rounded-lg">
              <div className="text-2xl font-bold text-purple-400 mb-2">Razorpay</div>
              <p className="text-sm text-gray-400">Secure Payments</p>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-16 bg-blue-600 text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Share Your Research?</h2>
          <p className="text-xl mb-8 text-blue-100">
            Join thousands of researchers who trust ScholarPress for their publishing needs
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button className="px-8 py-4 bg-white text-blue-600 font-semibold rounded-lg hover:bg-blue-50 transition-colors">
              Create Account
            </button>
            <button className="px-8 py-4 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-400 transition-colors border-2 border-blue-400">
              Learn More
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
