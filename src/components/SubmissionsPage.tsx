import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ManuscriptCard } from "./ManuscriptCard";

export function SubmissionsPage() {
  const manuscripts = useQuery(api.manuscripts.getMyManuscripts);
  const profile = useQuery(api.profiles.getCurrentProfile);

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Please complete your profile to view submissions.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">My Submissions</h1>
          <p className="text-lg text-gray-600">
            Track the status of your manuscript submissions
          </p>
        </div>

        {/* Stats */}
        {manuscripts && manuscripts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-md text-center">
              <div className="text-2xl font-bold text-blue-600">
                {manuscripts.length}
              </div>
              <div className="text-gray-600">Total Submissions</div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {manuscripts.filter(m => m.status === "under_review").length}
              </div>
              <div className="text-gray-600">Under Review</div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md text-center">
              <div className="text-2xl font-bold text-green-600">
                {manuscripts.filter(m => m.status === "accepted").length}
              </div>
              <div className="text-gray-600">Accepted</div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md text-center">
              <div className="text-2xl font-bold text-red-600">
                {manuscripts.filter(m => m.status === "rejected").length}
              </div>
              <div className="text-gray-600">Rejected</div>
            </div>
          </div>
        )}

        {/* Submissions List */}
        <div className="bg-white rounded-lg shadow-md">
          {manuscripts === undefined ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : manuscripts.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📝</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No submissions yet</h3>
              <p className="text-gray-600 mb-6">Start by submitting your first manuscript</p>
              <button
                onClick={() => window.location.hash = "#submit"}
                className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
              >
                Submit Manuscript
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {manuscripts.map((manuscript) => (
                <div key={manuscript._id} className="p-6">
                  <ManuscriptCard manuscript={manuscript} showDetails />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
