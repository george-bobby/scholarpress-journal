import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

interface ArticleDetailPageProps {
  articleId: Id<"articles">;
}

export function ArticleDetailPage({ articleId }: ArticleDetailPageProps) {
  const [isBookmarking, setIsBookmarking] = useState(false);
  const [showPayment, setShowPayment] = useState(false);

  const article = useQuery(api.articles.getArticleById, { id: articleId });
  const access = useQuery(api.articles.checkArticleAccess, { articleId });
  const isBookmarked = useQuery(api.bookmarks.isBookmarked, { articleId });
  
  const addBookmark = useMutation(api.bookmarks.addBookmark);
  const removeBookmark = useMutation(api.bookmarks.removeBookmark);
  const incrementDownload = useMutation(api.articles.incrementDownloadCount);
  const purchaseArticle = useMutation(api.subscriptions.purchaseArticle);

  const handleBookmark = async () => {
    setIsBookmarking(true);
    try {
      if (isBookmarked) {
        await removeBookmark({ articleId });
        toast.success("Bookmark removed");
      } else {
        await addBookmark({ articleId });
        toast.success("Article bookmarked");
      }
    } catch (error) {
      toast.error("Failed to update bookmark");
    } finally {
      setIsBookmarking(false);
    }
  };

  const handleDownload = async () => {
    if (!access?.hasAccess) {
      if (access?.reason === "Payment required") {
        setShowPayment(true);
        return;
      }
      toast.error(access?.reason || "Access denied");
      return;
    }

    try {
      await incrementDownload({ id: articleId });
      // In a real app, this would trigger the PDF download
      toast.success("Download started");
    } catch (error) {
      toast.error("Download failed");
    }
  };

  const handlePurchase = async () => {
    try {
      await purchaseArticle({ articleId });
      toast.success("Article purchased successfully!");
      setShowPayment(false);
    } catch (error) {
      toast.error("Purchase failed");
    }
  };

  const initializeRazorpay = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleRazorpayPayment = async () => {
    if (!article?.price) return;

    const res = await initializeRazorpay();
    if (!res) {
      toast.error("Razorpay SDK failed to load");
      return;
    }

    const options = {
      key: "rzp_test_RELuxFZ60AjYX5",
      amount: article.price,
      currency: "INR",
      name: "ScholarPress",
      description: `Purchase: ${article.title}`,
      handler: async function (response: any) {
        try {
          await handlePurchase();
        } catch (error) {
          toast.error("Payment verification failed");
        }
      },
      prefill: {
        name: "User",
        email: "user@example.com",
      },
      theme: {
        color: "#2563eb",
      },
    };

    const paymentObject = new (window as any).Razorpay(options);
    paymentObject.open();
  };

  if (!article) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <div className="flex justify-between items-start mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-4">
                <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                  {article.category}
                </span>
                {article.isOpenAccess ? (
                  <span className="px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full">
                    Open Access
                  </span>
                ) : (
                  <span className="px-3 py-1 bg-orange-100 text-orange-800 text-sm rounded-full">
                    ${(article.price || 0) / 100}
                  </span>
                )}
              </div>
              
              <h1 className="text-3xl font-bold text-gray-900 mb-4">
                {article.title}
              </h1>
              
              <div className="text-lg text-gray-600 mb-4">
                {article.authors.join(", ")}
              </div>
              
              <div className="flex items-center gap-6 text-sm text-gray-500 mb-6">
                <span>{article.journalName}</span>
                {article.volume && (
                  <span>Vol. {article.volume}{article.issue && `, Issue ${article.issue}`}</span>
                )}
                {article.pages && <span>Pages {article.pages}</span>}
                <span>{new Date(article.publishedDate).toLocaleDateString()}</span>
              </div>
            </div>
            
            <button
              onClick={handleBookmark}
              disabled={isBookmarking}
              className={`p-3 rounded-full transition-colors ${
                isBookmarked 
                  ? "text-yellow-600 bg-yellow-100 hover:bg-yellow-200" 
                  : "text-gray-400 bg-gray-100 hover:bg-gray-200"
              }`}
            >
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
              </svg>
            </button>
          </div>

          {/* Keywords */}
          <div className="flex flex-wrap gap-2 mb-6">
            {article.keywords.map((keyword) => (
              <span key={keyword} className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded">
                {keyword}
              </span>
            ))}
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{article.downloadCount}</div>
              <div className="text-sm text-gray-600">Downloads</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{article.citationCount}</div>
              <div className="text-sm text-gray-600">Citations</div>
            </div>
            {article.crossrefData && (
              <>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">{article.crossrefData.references}</div>
                  <div className="text-sm text-gray-600">References</div>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600">{article.crossrefData.citedBy}</div>
                  <div className="text-sm text-gray-600">Cited By</div>
                </div>
              </>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4">
            <button
              onClick={handleDownload}
              className="flex-1 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              {access?.hasAccess ? "Download PDF" : "Purchase & Download"}
            </button>
            {!access?.hasAccess && access?.reason === "Payment required" && (
              <button
                onClick={handleRazorpayPayment}
                className="px-6 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors"
              >
                Pay with Razorpay
              </button>
            )}
          </div>
        </div>

        {/* Abstract */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Abstract</h2>
          <p className="text-gray-700 leading-relaxed">
            {article.abstract}
          </p>
        </div>

        {/* DOI and Links */}
        {(article.doi || article.htmlContent) && (
          <div className="bg-white rounded-lg shadow-md p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Additional Information</h2>
            <div className="space-y-2">
              {article.doi && (
                <div>
                  <span className="font-medium text-gray-700">DOI: </span>
                  <a 
                    href={`https://doi.org/${article.doi}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800"
                  >
                    {article.doi}
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {showPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Purchase Article</h3>
            <p className="text-gray-600 mb-6">
              This article requires payment to access. Price: ${(article.price || 0) / 100}
            </p>
            <div className="flex gap-4">
              <button
                onClick={handleRazorpayPayment}
                className="flex-1 px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition-colors"
              >
                Pay with Razorpay
              </button>
              <button
                onClick={() => setShowPayment(false)}
                className="px-4 py-2 bg-gray-300 text-gray-700 font-medium rounded-md hover:bg-gray-400 transition-colors"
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
