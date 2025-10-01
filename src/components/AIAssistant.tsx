import { useState } from "react";
import { useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface AIAssistantProps {
  onTextImproved?: (improvedText: string) => void;
  onKeywordsGenerated?: (keywords: string[]) => void;
  onAbstractGenerated?: (abstract: string) => void;
}

export function AIAssistant({ onTextImproved, onKeywordsGenerated, onAbstractGenerated }: AIAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"improve" | "keywords" | "abstract" | "search">("improve");
  const [loading, setLoading] = useState(false);
  
  const [improveForm, setImproveForm] = useState({
    text: "",
    type: "general" as "abstract" | "introduction" | "conclusion" | "general",
  });
  
  const [keywordForm, setKeywordForm] = useState({
    title: "",
    abstract: "",
  });
  
  const [abstractForm, setAbstractForm] = useState({
    title: "",
    keywords: "",
    content: "",
  });
  
  const [searchForm, setSearchForm] = useState({
    query: "",
    context: "",
  });

  const improveWriting = useAction(api.ai.improveWriting);
  const generateKeywords = useAction(api.ai.generateKeywords);
  const generateAbstract = useAction(api.ai.generateAbstract);
  const smartSearch = useAction(api.ai.smartSearch);

  const handleImproveText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!improveForm.text.trim()) return;

    setLoading(true);
    try {
      const result = await improveWriting({
        text: improveForm.text,
        type: improveForm.type,
      });

      if (result.success) {
        onTextImproved?.(result.improvedText);
        toast.success("Text improved successfully!");
        setImproveForm({ text: "", type: "general" });
      } else {
        toast.error(result.error || "Failed to improve text");
      }
    } catch (error) {
      toast.error("Failed to improve text");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateKeywords = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keywordForm.title.trim() || !keywordForm.abstract.trim()) return;

    setLoading(true);
    try {
      const result = await generateKeywords({
        title: keywordForm.title,
        abstract: keywordForm.abstract,
      });

      if (result.success) {
        onKeywordsGenerated?.(result.keywords);
        toast.success("Keywords generated successfully!");
        setKeywordForm({ title: "", abstract: "" });
      } else {
        toast.error(result.error || "Failed to generate keywords");
      }
    } catch (error) {
      toast.error("Failed to generate keywords");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAbstract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!abstractForm.title.trim()) return;

    setLoading(true);
    try {
      const keywords = abstractForm.keywords.split(",").map(k => k.trim()).filter(k => k);
      const result = await generateAbstract({
        title: abstractForm.title,
        keywords,
        content: abstractForm.content || undefined,
      });

      if (result.success) {
        onAbstractGenerated?.(result.abstract);
        toast.success("Abstract generated successfully!");
        setAbstractForm({ title: "", keywords: "", content: "" });
      } else {
        toast.error(result.error || "Failed to generate abstract");
      }
    } catch (error) {
      toast.error("Failed to generate abstract");
    } finally {
      setLoading(false);
    }
  };

  const handleSmartSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchForm.query.trim()) return;

    setLoading(true);
    try {
      const result = await smartSearch({
        query: searchForm.query,
        context: searchForm.context || undefined,
      });

      if (result.success) {
        toast.success(`Found ${result.results.length} articles with enhanced search`);
        // You could emit an event or callback here to show results
      } else {
        toast.error(result.error || "Failed to perform smart search");
      }
    } catch (error) {
      toast.error("Failed to perform smart search");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-purple-600 text-white p-4 rounded-full shadow-lg hover:bg-purple-700 transition-colors z-50"
        title="AI Assistant"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 bg-white rounded-lg shadow-xl border w-96 max-h-[600px] overflow-hidden z-50">
      {/* Header */}
      <div className="bg-purple-600 text-white p-4 flex justify-between items-center">
        <h3 className="font-semibold flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          AI Assistant
        </h3>
        <button
          onClick={() => setIsOpen(false)}
          className="text-white hover:text-gray-200"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b">
        {[
          { key: "improve", label: "Improve" },
          { key: "keywords", label: "Keywords" },
          { key: "abstract", label: "Abstract" },
          { key: "search", label: "Search" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`flex-1 px-3 py-2 text-sm font-medium ${
              activeTab === tab.key
                ? "bg-purple-50 text-purple-700 border-b-2 border-purple-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-4 max-h-[400px] overflow-y-auto">
        {activeTab === "improve" && (
          <form onSubmit={handleImproveText} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Text Type
              </label>
              <select
                value={improveForm.type}
                onChange={(e) => setImproveForm({ ...improveForm, type: e.target.value as any })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="general">General Text</option>
                <option value="abstract">Abstract</option>
                <option value="introduction">Introduction</option>
                <option value="conclusion">Conclusion</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Text to Improve
              </label>
              <textarea
                value={improveForm.text}
                onChange={(e) => setImproveForm({ ...improveForm, text: e.target.value })}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="Paste your text here..."
              />
            </div>
            <button
              type="submit"
              disabled={loading || !improveForm.text.trim()}
              className="w-full px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50 text-sm"
            >
              {loading ? "Improving..." : "Improve Text"}
            </button>
          </form>
        )}

        {activeTab === "keywords" && (
          <form onSubmit={handleGenerateKeywords} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Paper Title
              </label>
              <input
                type="text"
                value={keywordForm.title}
                onChange={(e) => setKeywordForm({ ...keywordForm, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="Enter paper title..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Abstract
              </label>
              <textarea
                value={keywordForm.abstract}
                onChange={(e) => setKeywordForm({ ...keywordForm, abstract: e.target.value })}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="Enter abstract..."
              />
            </div>
            <button
              type="submit"
              disabled={loading || !keywordForm.title.trim() || !keywordForm.abstract.trim()}
              className="w-full px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50 text-sm"
            >
              {loading ? "Generating..." : "Generate Keywords"}
            </button>
          </form>
        )}

        {activeTab === "abstract" && (
          <form onSubmit={handleGenerateAbstract} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Paper Title
              </label>
              <input
                type="text"
                value={abstractForm.title}
                onChange={(e) => setAbstractForm({ ...abstractForm, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="Enter paper title..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Keywords (comma-separated)
              </label>
              <input
                type="text"
                value={abstractForm.keywords}
                onChange={(e) => setAbstractForm({ ...abstractForm, keywords: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="keyword1, keyword2, keyword3..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Content Outline (optional)
              </label>
              <textarea
                value={abstractForm.content}
                onChange={(e) => setAbstractForm({ ...abstractForm, content: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="Brief outline of your research..."
              />
            </div>
            <button
              type="submit"
              disabled={loading || !abstractForm.title.trim()}
              className="w-full px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50 text-sm"
            >
              {loading ? "Generating..." : "Generate Abstract"}
            </button>
          </form>
        )}

        {activeTab === "search" && (
          <form onSubmit={handleSmartSearch} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Search Query
              </label>
              <input
                type="text"
                value={searchForm.query}
                onChange={(e) => setSearchForm({ ...searchForm, query: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="Enter search terms..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Context (optional)
              </label>
              <textarea
                value={searchForm.context}
                onChange={(e) => setSearchForm({ ...searchForm, context: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                placeholder="Additional context for better search results..."
              />
            </div>
            <button
              type="submit"
              disabled={loading || !searchForm.query.trim()}
              className="w-full px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50 text-sm"
            >
              {loading ? "Searching..." : "Smart Search"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
