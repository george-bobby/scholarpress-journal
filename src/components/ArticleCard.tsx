import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Doc } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

interface ArticleCardProps {
  article: Doc<"articles">;
  showBookmark?: boolean;
}

export function ArticleCard({ article, showBookmark = false }: ArticleCardProps) {
  const [isBookmarking, setIsBookmarking] = useState(false);
  
  const isBookmarked = useQuery(
    api.bookmarks.isBookmarked, 
    showBookmark ? { articleId: article._id } : "skip"
  );
  const addBookmark = useMutation(api.bookmarks.addBookmark);
  const removeBookmark = useMutation(api.bookmarks.removeBookmark);

  const handleBookmark = async () => {
    if (!showBookmark) return;
    
    setIsBookmarking(true);
    try {
      if (isBookmarked) {
        await removeBookmark({ articleId: article._id });
        toast.success("Bookmark removed");
      } else {
        await addBookmark({ articleId: article._id });
        toast.success("Article bookmarked");
      }
    } catch (error) {
      toast.error("Failed to update bookmark");
    } finally {
      setIsBookmarking(false);
    }
  };

  const handleViewArticle = () => {
    window.location.hash = `#article=${article._id}`;
  };

  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
              {article.category}
            </span>
            {article.isOpenAccess ? (
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                Open Access
              </span>
            ) : (
              <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-full">
                ${(article.price || 0) / 100}
              </span>
            )}
          </div>
          
          <h3 
            className="text-xl font-semibold text-gray-900 mb-2 cursor-pointer hover:text-blue-600 transition-colors"
            onClick={handleViewArticle}
          >
            {article.title}
          </h3>
          
          <p className="text-gray-600 text-sm mb-3">
            {article.authors.join(", ")}
          </p>
          
          <p className="text-gray-700 mb-4 line-clamp-3">
            {article.abstract}
          </p>
        </div>
        
        {showBookmark && (
          <button
            onClick={handleBookmark}
            disabled={isBookmarking}
            className={`ml-4 p-2 rounded-full transition-colors ${
              isBookmarked 
                ? "text-yellow-600 bg-yellow-100 hover:bg-yellow-200" 
                : "text-gray-400 bg-gray-100 hover:bg-gray-200"
            }`}
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {article.keywords.slice(0, 4).map((keyword) => (
          <span key={keyword} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
            {keyword}
          </span>
        ))}
        {article.keywords.length > 4 && (
          <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
            +{article.keywords.length - 4} more
          </span>
        )}
      </div>

      <div className="flex justify-between items-center text-sm text-gray-500 mb-4">
        <div className="flex items-center gap-4">
          <span>{article.journalName}</span>
          {article.volume && (
            <span>Vol. {article.volume}{article.issue && `, Issue ${article.issue}`}</span>
          )}
        </div>
        <span>{new Date(article.publishedDate).toLocaleDateString()}</span>
      </div>

      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span className="flex items-center gap-1">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
            {article.downloadCount}
          </span>
          <span className="flex items-center gap-1">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
            </svg>
            {article.citationCount}
          </span>
        </div>
        
        <button
          onClick={handleViewArticle}
          className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
        >
          View Article
        </button>
      </div>
    </div>
  );
}
