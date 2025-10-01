import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function ManuscriptSubmission() {
  const [formData, setFormData] = useState({
    title: "",
    abstract: "",
    keywords: [] as string[],
    coAuthors: [] as string[],
    journalCategory: "",
  });
  const [keywordInput, setKeywordInput] = useState("");
  const [coAuthorInput, setCoAuthorInput] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitManuscript = useMutation(api.manuscripts.submitManuscript);
  const generateUploadUrl = useMutation(api.manuscripts.generateUploadUrl);
  const categories = useQuery(api.journals.getJournalCategories);

  const addKeyword = () => {
    if (keywordInput.trim() && !formData.keywords.includes(keywordInput.trim())) {
      setFormData({
        ...formData,
        keywords: [...formData.keywords, keywordInput.trim()],
      });
      setKeywordInput("");
    }
  };

  const removeKeyword = (keyword: string) => {
    setFormData({
      ...formData,
      keywords: formData.keywords.filter(k => k !== keyword),
    });
  };

  const addCoAuthor = () => {
    if (coAuthorInput.trim() && !formData.coAuthors.includes(coAuthorInput.trim())) {
      setFormData({
        ...formData,
        coAuthors: [...formData.coAuthors, coAuthorInput.trim()],
      });
      setCoAuthorInput("");
    }
  };

  const removeCoAuthor = (author: string) => {
    setFormData({
      ...formData,
      coAuthors: formData.coAuthors.filter(a => a !== author),
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== "application/pdf") {
        toast.error("Please select a PDF file");
        return;
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast.error("File size must be less than 10MB");
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.abstract || !formData.journalCategory) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (formData.keywords.length === 0) {
      toast.error("Please add at least one keyword");
      return;
    }

    setIsSubmitting(true);
    try {
      let manuscriptFileId = undefined;

      // Upload file if selected
      if (selectedFile) {
        const uploadUrl = await generateUploadUrl();
        const result = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": selectedFile.type },
          body: selectedFile,
        });
        
        if (!result.ok) {
          throw new Error("File upload failed");
        }
        
        const { storageId } = await result.json();
        manuscriptFileId = storageId;
      }

      await submitManuscript({
        title: formData.title,
        abstract: formData.abstract,
        keywords: formData.keywords,
        coAuthors: formData.coAuthors.length > 0 ? formData.coAuthors : undefined,
        journalCategory: formData.journalCategory,
        manuscriptFileId,
      });

      toast.success("Manuscript submitted successfully!");
      
      // Reset form
      setFormData({
        title: "",
        abstract: "",
        keywords: [],
        coAuthors: [],
        journalCategory: "",
      });
      setSelectedFile(null);
      
      // Navigate to submissions page
      window.location.hash = "#submissions";
      
    } catch (error) {
      toast.error("Failed to submit manuscript");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-8">Submit Manuscript</h2>
        
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter manuscript title"
              required
            />
          </div>

          {/* Abstract */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Abstract *
            </label>
            <textarea
              value={formData.abstract}
              onChange={(e) => setFormData({ ...formData, abstract: e.target.value })}
              rows={6}
              className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter manuscript abstract"
              required
            />
          </div>

          {/* Journal Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Journal Category *
            </label>
            <select
              value={formData.journalCategory}
              onChange={(e) => setFormData({ ...formData, journalCategory: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Select a category</option>
              {categories?.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          {/* Keywords */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Keywords *
            </label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Add keyword"
                onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addKeyword())}
              />
              <button
                type="button"
                onClick={addKeyword}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.keywords.map((keyword) => (
                <span
                  key={keyword}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                >
                  {keyword}
                  <button
                    type="button"
                    onClick={() => removeKeyword(keyword)}
                    className="ml-2 text-blue-600 hover:text-blue-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Co-authors */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Co-authors
            </label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={coAuthorInput}
                onChange={(e) => setCoAuthorInput(e.target.value)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Add co-author name"
                onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addCoAuthor())}
              />
              <button
                type="button"
                onClick={addCoAuthor}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.coAuthors.map((author) => (
                <span
                  key={author}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 text-green-800"
                >
                  {author}
                  <button
                    type="button"
                    onClick={() => removeCoAuthor(author)}
                    className="ml-2 text-green-600 hover:text-green-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* File Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Manuscript File (PDF)
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer flex flex-col items-center"
              >
                <svg className="w-12 h-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <span className="text-gray-600">
                  {selectedFile ? selectedFile.name : "Click to upload PDF file"}
                </span>
                <span className="text-sm text-gray-500 mt-1">
                  Maximum file size: 10MB
                </span>
              </label>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? "Submitting..." : "Submit Manuscript"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
