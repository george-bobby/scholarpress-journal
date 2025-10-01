import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ManuscriptCard } from "./ManuscriptCard";
import { BookmarkCard } from "./BookmarkCard";
import { toast } from "sonner";

export function Dashboard() {
  const profile = useQuery(api.profiles.getCurrentProfile);
  const manuscripts = useQuery(api.manuscripts.getMyManuscripts);
  const bookmarks = useQuery(api.bookmarks.getMyBookmarks);
  const recentArticles = useQuery(api.articles.getRecentArticles, { limit: 5 });
  const stats = useQuery(api.articles.getPublishingStats);
  const seedSampleData = useMutation(api.sampleData.seedSampleData);

  const handleSeedData = async () => {
    try {
      await seedSampleData();
      toast.success("Sample data seeded successfully!");
    } catch (error) {
      toast.error("Failed to seed sample data");
    }
  };

  if (!profile) return null;

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          Welcome back, {profile.firstName} {profile.lastName}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <h3 className="font-semibold text-blue-900">Role</h3>
            <p className="text-blue-700 capitalize">{profile.role}</p>
          </div>
          {profile.affiliation && (
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="font-semibold text-green-900">Affiliation</h3>
              <p className="text-green-700">{profile.affiliation}</p>
            </div>
          )}
          {profile.orcid && (
            <div className="bg-purple-50 p-4 rounded-lg">
              <h3 className="font-semibold text-purple-900">ORCID</h3>
              <p className="text-purple-700">{profile.orcid}</p>
            </div>
          )}
        </div>
        
        {(profile.role === "admin" || profile.role === "editor") && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <button
              onClick={handleSeedData}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors text-sm"
            >
              Seed Sample Data
            </button>
          </div>
        )}
      </div>

      {profile.role === "author" && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">My Manuscripts</h3>
          {manuscripts && manuscripts.length > 0 ? (
            <div className="space-y-4">
              {manuscripts.map((manuscript) => (
                <ManuscriptCard key={manuscript._id} manuscript={manuscript} />
              ))}
            </div>
          ) : (
            <p className="text-gray-600">No manuscripts submitted yet.</p>
          )}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">My Bookmarks</h3>
        {bookmarks && bookmarks.length > 0 ? (
          <div className="space-y-4">
            {bookmarks.slice(0, 3).map((bookmark) => (
              <BookmarkCard key={bookmark._id} bookmark={bookmark} />
            ))}
            {bookmarks.length > 3 && (
              <p className="text-sm text-gray-500">
                And {bookmarks.length - 3} more bookmarked articles...
              </p>
            )}
          </div>
        ) : (
          <p className="text-gray-600">No bookmarked articles yet.</p>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Recent Publications</h3>
        {recentArticles && recentArticles.length > 0 ? (
          <div className="space-y-4">
            {recentArticles.map((article) => (
              <div key={article._id} className="border-l-4 border-blue-500 pl-4">
                <h4 className="font-semibold text-gray-900">{article.title}</h4>
                <p className="text-sm text-gray-600">
                  {article.journalName} • {new Date(article.publishedDate).toLocaleDateString()}
                </p>
                <p className="text-sm text-gray-700 mt-1">
                  {article.abstract.substring(0, 150)}...
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-600">No recent publications.</p>
        )}
      </div>
    </div>
  );
}
