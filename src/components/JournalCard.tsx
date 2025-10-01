import { Doc } from "../../convex/_generated/dataModel";

interface JournalCardProps {
  journal: Doc<"journals">;
}

export function JournalCard({ journal }: JournalCardProps) {
  const getImpactFactorColor = (impactFactor: number) => {
    if (impactFactor >= 5) return "text-green-600 bg-green-100";
    if (impactFactor >= 2) return "text-yellow-600 bg-yellow-100";
    return "text-gray-600 bg-gray-100";
  };

  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-lg font-semibold text-gray-900 flex-1 mr-4">
          {journal.name}
        </h3>
        {journal.impactFactor && (
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getImpactFactorColor(journal.impactFactor)}`}>
            IF: {journal.impactFactor}
          </span>
        )}
      </div>

      <p className="text-gray-600 text-sm mb-4 line-clamp-3">
        {journal.description}
      </p>

      <div className="space-y-2 mb-4">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Category:</span>
          <span className="font-medium text-gray-700">{journal.category}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Publisher:</span>
          <span className="font-medium text-gray-700">{journal.publisher}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">ISSN:</span>
          <span className="font-medium text-gray-700">{journal.issn}</span>
        </div>
        {journal.openAccess && (
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Access:</span>
            <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
              Open Access
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-1 mb-4">
        {journal.subjects?.slice(0, 3).map((subject) => (
          <span key={subject} className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
            {subject}
          </span>
        ))}
        {journal.subjects && journal.subjects.length > 3 && (
          <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
            +{journal.subjects.length - 3} more
          </span>
        )}
      </div>

      <div className="flex justify-between items-center">
        <div className="text-sm text-gray-500">
          {journal.articlesCount || 0} articles
        </div>
        <button className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors">
          View Journal
        </button>
      </div>
    </div>
  );
}
