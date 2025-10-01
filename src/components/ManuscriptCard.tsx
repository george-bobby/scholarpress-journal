import { Doc } from "../../convex/_generated/dataModel";

interface ManuscriptCardProps {
  manuscript: Doc<"manuscripts">;
  showDetails?: boolean;
}

export function ManuscriptCard({ manuscript, showDetails = false }: ManuscriptCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "draft":
        return "bg-gray-100 text-gray-800";
      case "submitted":
        return "bg-blue-100 text-blue-800";
      case "under_review":
        return "bg-yellow-100 text-yellow-800";
      case "revision_requested":
        return "bg-orange-100 text-orange-800";
      case "accepted":
        return "bg-green-100 text-green-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      case "published":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "draft":
        return "Draft";
      case "submitted":
        return "Submitted";
      case "under_review":
        return "Under Review";
      case "revision_requested":
        return "Revision Requested";
      case "accepted":
        return "Accepted";
      case "rejected":
        return "Rejected";
      case "published":
        return "Published";
      default:
        return status;
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
      <div className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {manuscript.title}
            </h3>
            <div className="flex items-center gap-4 text-sm text-gray-500 mb-2">
              <span>Category: {manuscript.journalCategory}</span>
              <span>Submitted: {new Date(manuscript.submissionDate).toLocaleDateString()}</span>
              <span>Updated: {new Date(manuscript.lastUpdated).toLocaleDateString()}</span>
            </div>
          </div>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(manuscript.status)}`}>
            {getStatusText(manuscript.status)}
          </span>
        </div>

        {showDetails && (
          <>
            <p className="text-gray-700 mb-4 line-clamp-3">
              {manuscript.abstract}
            </p>

            <div className="flex flex-wrap gap-2 mb-4">
              {manuscript.keywords.slice(0, 5).map((keyword) => (
                <span key={keyword} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                  {keyword}
                </span>
              ))}
              {manuscript.keywords.length > 5 && (
                <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                  +{manuscript.keywords.length - 5} more
                </span>
              )}
            </div>

            {manuscript.coAuthors && manuscript.coAuthors.length > 0 && (
              <div className="mb-4">
                <span className="text-sm font-medium text-gray-700">Co-authors: </span>
                <span className="text-sm text-gray-600">{manuscript.coAuthors.join(", ")}</span>
              </div>
            )}

            {manuscript.reviewerComments && (
              <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h4 className="font-medium text-yellow-800 mb-2">Reviewer Comments:</h4>
                <p className="text-yellow-700 text-sm">{manuscript.reviewerComments}</p>
              </div>
            )}

            {manuscript.editorNotes && (
              <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-medium text-blue-800 mb-2">Editor Notes:</h4>
                <p className="text-blue-700 text-sm">{manuscript.editorNotes}</p>
              </div>
            )}

            {manuscript.doi && (
              <div className="mb-4">
                <span className="text-sm font-medium text-gray-700">DOI: </span>
                <a 
                  href={`https://doi.org/${manuscript.doi}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  {manuscript.doi}
                </a>
              </div>
            )}
          </>
        )}

        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-500">
            {manuscript.journalId ? "Assigned to journal" : "Awaiting journal assignment"}
          </div>
          <div className="flex gap-2">
            {manuscript.manuscriptFileId && (
              <button className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors">
                View File
              </button>
            )}
            <button className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors">
              View Details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
