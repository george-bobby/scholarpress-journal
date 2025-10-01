import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { Id } from "../../convex/_generated/dataModel";

export function ReviewerDashboard() {
  const [selectedReview, setSelectedReview] = useState<Id<"reviews"> | null>(null);
  const [reviewForm, setReviewForm] = useState({
    recommendation: "",
    comments: "",
    confidentialComments: "",
    rating: 5,
  });

  const reviews = useQuery(api.reviews.getMyReviews);
  const submitReview = useMutation(api.reviews.submitReview);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReview) return;

    if (!reviewForm.recommendation || !reviewForm.comments) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      await submitReview({
        reviewId: selectedReview,
        recommendation: reviewForm.recommendation as any,
        comments: reviewForm.comments,
        confidentialComments: reviewForm.confidentialComments || undefined,
        rating: reviewForm.rating,
      });
      
      toast.success("Review submitted successfully");
      setSelectedReview(null);
      setReviewForm({
        recommendation: "",
        comments: "",
        confidentialComments: "",
        rating: 5,
      });
    } catch (error) {
      toast.error("Failed to submit review");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "assigned":
        return "bg-blue-100 text-blue-800";
      case "in_progress":
        return "bg-yellow-100 text-yellow-800";
      case "completed":
        return "bg-green-100 text-green-800";
      case "overdue":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const isOverdue = (dueDate: number) => {
    return Date.now() > dueDate;
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Reviewer Dashboard</h2>
        
        {/* Review Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">
              {reviews?.filter(r => r.status === "assigned").length || 0}
            </div>
            <div className="text-sm text-blue-800">Assigned</div>
          </div>
          <div className="text-center p-4 bg-yellow-50 rounded-lg">
            <div className="text-2xl font-bold text-yellow-600">
              {reviews?.filter(r => r.status === "in_progress").length || 0}
            </div>
            <div className="text-sm text-yellow-800">In Progress</div>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {reviews?.filter(r => r.status === "completed").length || 0}
            </div>
            <div className="text-sm text-green-800">Completed</div>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <div className="text-2xl font-bold text-red-600">
              {reviews?.filter(r => isOverdue(r.dueDate) && r.status !== "completed").length || 0}
            </div>
            <div className="text-sm text-red-800">Overdue</div>
          </div>
        </div>
      </div>

      {/* Reviews List */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">My Review Assignments</h3>

        {reviews === undefined ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600">No review assignments yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review._id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h4 className="text-lg font-semibold text-gray-900 mb-2">
                      {review.manuscript?.title}
                    </h4>
                    <div className="flex items-center gap-4 text-sm text-gray-500 mb-2">
                      <span>Assigned: {new Date(review.assignedDate).toLocaleDateString()}</span>
                      <span>Due: {new Date(review.dueDate).toLocaleDateString()}</span>
                      {isOverdue(review.dueDate) && review.status !== "completed" && (
                        <span className="text-red-600 font-medium">OVERDUE</span>
                      )}
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(review.status)}`}>
                    {review.status.replace("_", " ").toUpperCase()}
                  </span>
                </div>

                {review.manuscript && (
                  <div className="mb-4">
                    <p className="text-gray-700 mb-2">
                      <strong>Abstract:</strong> {review.manuscript.abstract.substring(0, 200)}...
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {review.manuscript.keywords.slice(0, 5).map((keyword) => (
                        <span key={keyword} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {review.status === "completed" ? (
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-medium text-green-800">Review Completed</span>
                      <span className="text-sm text-green-600">
                        on {new Date(review.completedDate!).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="text-sm text-green-700">
                      Recommendation: <span className="font-medium">{review.recommendation}</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedReview(review._id)}
                      className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
                    >
                      {review.status === "assigned" ? "Start Review" : "Continue Review"}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Form Modal */}
      {selectedReview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Submit Review</h3>
            
            <form onSubmit={handleSubmitReview} className="space-y-6">
              {/* Recommendation */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Recommendation *
                </label>
                <select
                  value={reviewForm.recommendation}
                  onChange={(e) => setReviewForm({ ...reviewForm, recommendation: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select recommendation</option>
                  <option value="accept">Accept</option>
                  <option value="minor_revision">Minor Revision</option>
                  <option value="major_revision">Major Revision</option>
                  <option value="reject">Reject</option>
                </select>
              </div>

              {/* Comments */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Comments for Authors *
                </label>
                <textarea
                  value={reviewForm.comments}
                  onChange={(e) => setReviewForm({ ...reviewForm, comments: e.target.value })}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Provide detailed feedback for the authors..."
                  required
                />
              </div>

              {/* Confidential Comments */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Confidential Comments for Editor
                </label>
                <textarea
                  value={reviewForm.confidentialComments}
                  onChange={(e) => setReviewForm({ ...reviewForm, confidentialComments: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Comments visible only to the editor..."
                />
              </div>

              {/* Rating */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Overall Rating (1-10)
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-4">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition-colors"
                >
                  Submit Review
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedReview(null)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 font-medium rounded-md hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
