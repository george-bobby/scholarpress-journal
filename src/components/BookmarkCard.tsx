import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Doc } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

interface BookmarkCardProps {
  bookmark: {
    _id: string;
    userId: string;
    articleId: string;
    savedDate: number;
    article: Doc<"articles"> | null;
  };
}

export function BookmarkCard({ bookmark }: BookmarkCardProps) {
  const removeBookmark = useMutation(api.bookmarks.removeBookmark);

  if (!bookmark.article) return null;

  const { article } = bookmark;

  const handleRemoveBookmark = async () => {
    try {
      await removeBookmark({ articleId: article._id });
      toast.success("Bookmark removed");
    } catch (error) {
      toast.error("Failed to remove bookmark");
    }
  };

  const handleViewArticle = () => {
    window.location.hash = `#article=${article._id}`;
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-2">
        <h4 className="font-semibold text-gray-900 flex-1">{article.title}</h4>
        <div className="flex items-center space-x-2">
          {article.isOpenAccess && (
            <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
              Open Access
            </span>
          )}
        </div>
      </div>
      
      <p className="text-sm text-gray-600 mb-2">
        {article.abstract.substring(0, 150)}...
      </p>
      
      <div className="flex flex-wrap gap-1 mb-2">
        {article.keywords.slice(0, 3).map((keyword) => (
          <span key={keyword} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
            {keyword}
          </span>
        ))}
      </div>
      
      <div className="flex justify-between items-center text-sm text-gray-500">
        <span>{article.journalName}</span>
        <span>Published: {new Date(article.publishedDate).toLocaleDateString()}</span>
      </div>
      
      <div className="flex justify-between items-center text-sm text-gray-500 mt-2">
        <span>Authors: {article.authors.join(", ")}</span>
        <span>Downloads: {article.downloadCount}</span>
      </div>
    </div>
  );
}
