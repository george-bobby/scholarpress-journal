import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ManuscriptCard } from "./ManuscriptCard";
import { toast } from "sonner";
import { Id } from "../../convex/_generated/dataModel";

export function EditorDashboard() {
  const [selectedStatus, setSelectedStatus] = useState<string>("submitted");
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedManuscript, setSelectedManuscript] = useState<Id<"manuscripts"> | null>(null);

  const manuscripts = useQuery(api.manuscripts.getManuscriptsByStatus, {
    status: selectedStatus as any,
  });
  const availableReviewers = useQuery(
    api.reviews.getAvailableReviewers,
    selectedManuscript ? { category: "general" } : "skip"
  );
  const assignReviewer = useMutation(api.reviews.assignReviewer);
  const updateStatus = useMutation(api.manuscripts.updateManuscriptStatus);

  const handleAssignReviewer = async (reviewerId: Id<"users">) => {
    if (!selectedManuscript) return;

    try {
      const dueDate = Date.now() + (14 * 24 * 60 * 60 * 1000); // 14 days from now
      await assignReviewer({
        manuscriptId: selectedManuscript,
        reviewerId,
        dueDate,
      });
      toast.success("Reviewer assigned successfully");
      setShowAssignModal(false);
      setSelectedManuscript(null);
    } catch (error) {
      toast.error("Failed to assign reviewer");
    }
  };

  const handleStatusUpdate = async (manuscriptId: Id<"manuscripts">, newStatus: string) => {
    try {
      await updateStatus({
        manuscriptId,
        status: newStatus as any,
      });
      toast.success("Status updated successfully");
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const statusCounts = {
    submitted: manuscripts?.filter(m => m.status === "submitted").length || 0,
    under_review: manuscripts?.filter(m => m.status === "under_review").length || 0,
    revision_requested: manuscripts?.filter(m => m.status === "revision_requested").length || 0,
    accepted: manuscripts?.filter(m => m.status === "accepted").length || 0,
    rejected: manuscripts?.filter(m => m.status === "rejected").length || 0,
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Editorial Dashboard</h2>
        
        {/* Status Overview */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{statusCounts.submitted}</div>
            <div className="text-sm text-blue-800">New Submissions</div>
          </div>
          <div className="text-center p-4 bg-yellow-50 rounded-lg">
            <div className="text-2xl font-bold text-yellow-600">{statusCounts.under_review}</div>
            <div className="text-sm text-yellow-800">Under Review</div>
          </div>
          <div className="text-center p-4 bg-orange-50 rounded-lg">
            <div className="text-2xl font-bold text-orange-600">{statusCounts.revision_requested}</div>
            <div className="text-sm text-orange-800">Revisions Needed</div>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">{statusCounts.accepted}</div>
            <div className="text-sm text-green-800">Accepted</div>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <div className="text-2xl font-bold text-red-600">{statusCounts.rejected}</div>
            <div className="text-sm text-red-800">Rejected</div>
          </div>
        </div>

        {/* Status Filter */}
        <div className="flex flex-wrap gap-2">
          {[
            { key: "submitted", label: "New Submissions" },
            { key: "under_review", label: "Under Review" },
            { key: "revision_requested", label: "Revisions Needed" },
            { key: "accepted", label: "Accepted" },
            { key: "rejected", label: "Rejected" },
          ].map((status) => (
            <button
              key={status.key}
              onClick={() => setSelectedStatus(status.key)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                selectedStatus === status.key
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {status.label}
            </button>
          ))}
        </div>
      </div>

      {/* Manuscripts List */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">
          {selectedStatus === "submitted" && "New Submissions"}
          {selectedStatus === "under_review" && "Manuscripts Under Review"}
          {selectedStatus === "revision_requested" && "Revisions Requested"}
          {selectedStatus === "accepted" && "Accepted Manuscripts"}
          {selectedStatus === "rejected" && "Rejected Manuscripts"}
        </h3>

        {manuscripts === undefined ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          </div>
        ) : manuscripts.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600">No manuscripts found for this status.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {manuscripts.map((manuscript) => (
              <div key={manuscript._id} className="border border-gray-200 rounded-lg p-4">
                <ManuscriptCard manuscript={manuscript} showDetails />
                
                {/* Editor Actions */}
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex flex-wrap gap-2">
                    {manuscript.status === "submitted" && (
                      <>
                        <button
                          onClick={() => {
                            setSelectedManuscript(manuscript._id);
                            setShowAssignModal(true);
                          }}
                          className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                        >
                          Assign Reviewer
                        </button>
                        <button
                          onClick={() => handleStatusUpdate(manuscript._id, "under_review")}
                          className="px-3 py-1 bg-yellow-600 text-white text-sm rounded hover:bg-yellow-700 transition-colors"
                        >
                          Move to Review
                        </button>
                      </>
                    )}
                    
                    {manuscript.status === "under_review" && (
                      <>
                        <button
                          onClick={() => handleStatusUpdate(manuscript._id, "revision_requested")}
                          className="px-3 py-1 bg-orange-600 text-white text-sm rounded hover:bg-orange-700 transition-colors"
                        >
                          Request Revision
                        </button>
                        <button
                          onClick={() => handleStatusUpdate(manuscript._id, "accepted")}
                          className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleStatusUpdate(manuscript._id, "rejected")}
                          className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    
                    {manuscript.status === "accepted" && (
                      <button
                        onClick={() => handleStatusUpdate(manuscript._id, "published")}
                        className="px-3 py-1 bg-purple-600 text-white text-sm rounded hover:bg-purple-700 transition-colors"
                      >
                        Publish
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Assign Reviewer Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Assign Reviewer</h3>
            
            {availableReviewers === undefined ? (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : availableReviewers.length === 0 ? (
              <p className="text-gray-600 mb-4">No available reviewers found.</p>
            ) : (
              <div className="space-y-2 mb-4 max-h-60 overflow-y-auto">
                {availableReviewers.map((reviewer) => (
                  <div
                    key={reviewer._id}
                    className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                    onClick={() => handleAssignReviewer(reviewer.userId)}
                  >
                    <div className="font-medium text-gray-900">
                      {reviewer.firstName} {reviewer.lastName}
                    </div>
                    <div className="text-sm text-gray-600">{reviewer.affiliation}</div>
                    {reviewer.expertise && (
                      <div className="text-xs text-gray-500 mt-1">
                        Expertise: {reviewer.expertise.join(", ")}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowAssignModal(false);
                  setSelectedManuscript(null);
                }}
                className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
