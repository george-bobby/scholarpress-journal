import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { useState, useEffect } from "react";
import { Dashboard } from "./components/Dashboard";
import { BrowsePage } from "./components/BrowsePage";
import { ManuscriptSubmission } from "./components/ManuscriptSubmission";
import { ProfileSetup } from "./components/ProfileSetup";
import { HomePage } from "./components/HomePage";
import { JournalsPage } from "./components/JournalsPage";
import { SubmissionsPage } from "./components/SubmissionsPage";
import { ArticleDetailPage } from "./components/ArticleDetailPage";
import { EditorDashboard } from "./components/EditorDashboard";
import { ReviewerDashboard } from "./components/ReviewerDashboard";
import { SubscriptionPage } from "./components/SubscriptionPage";
import { NotificationCenter } from "./components/NotificationCenter";
import { AIAssistant } from "./components/AIAssistant";
import { InstitutionalDashboard } from "./components/InstitutionalDashboard";
import { InstitutionalLogin } from "./components/InstitutionalLogin";
import { AuthModal } from "./components/AuthModal";
import { Id } from "../convex/_generated/dataModel";

type TabType = "home" | "journals" | "dashboard" | "browse" | "submit" | "submissions" | "article" | "editor" | "reviewer" | "subscription" | "institutional";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [articleId, setArticleId] = useState<Id<"articles"> | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Handle URL hash changes
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1);
      if (hash.startsWith("article=")) {
        const id = hash.replace("article=", "") as Id<"articles">;
        setArticleId(id);
        setActiveTab("article");
      } else if (hash.startsWith("search=")) {
        setActiveTab("browse");
      } else if (["home", "journals", "dashboard", "browse", "submit", "submissions", "editor", "reviewer", "subscription", "institutional"].includes(hash)) {
        setActiveTab(hash as TabType);
      }
    };

    handleHashChange();
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    window.location.hash = tab;
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex justify-between items-center">
          <div className="flex items-center space-x-8">
            <button
              onClick={() => handleTabChange("home")}
              className="text-2xl font-bold text-blue-600 hover:text-blue-700 transition-colors"
            >
              ScholarPress
            </button>
            <nav className="flex space-x-6">
              <button
                onClick={() => handleTabChange("home")}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "home"
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:text-gray-900"
                  }`}
              >
                Home
              </button>
              <button
                onClick={() => handleTabChange("journals")}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "journals"
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:text-gray-900"
                  }`}
              >
                Journals
              </button>
              <button
                onClick={() => handleTabChange("browse")}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "browse"
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:text-gray-900"
                  }`}
              >
                Browse Articles
              </button>
              <button
                onClick={() => handleTabChange("subscription")}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "subscription"
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:text-gray-900"
                  }`}
              >
                Pricing
              </button>
              <Authenticated>
                <AuthenticatedNav activeTab={activeTab} handleTabChange={handleTabChange} />
              </Authenticated>
            </nav>
          </div>
          <div className="flex items-center space-x-4">
            <Authenticated>
              <NotificationCenter />
              <SignOutButton />
            </Authenticated>
            <Unauthenticated>
              <button
                onClick={() => setIsAuthModalOpen(true)}
                className="px-4 py-2 text-blue-600 hover:text-blue-700 font-medium transition-colors"
              >
                Sign In
              </button>
            </Unauthenticated>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Content activeTab={activeTab} articleId={articleId} />
      </main>

      <Authenticated>
        <AIAssistant />
      </Authenticated>

      {/* Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

      <Toaster />
    </div>
  );
}

function AuthenticatedNav({ activeTab, handleTabChange }: { activeTab: TabType; handleTabChange: (tab: TabType) => void }) {
  const profile = useQuery(api.profiles.getCurrentProfile);
  const myInstitution = useQuery(api.institutions.getMyInstitution);

  return (
    <>
      <button
        onClick={() => handleTabChange("dashboard")}
        className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "dashboard"
          ? "bg-blue-100 text-blue-700"
          : "text-gray-600 hover:text-gray-900"
          }`}
      >
        Dashboard
      </button>

      {myInstitution && (
        <button
          onClick={() => handleTabChange("institutional")}
          className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "institutional"
            ? "bg-blue-100 text-blue-700"
            : "text-gray-600 hover:text-gray-900"
            }`}
        >
          Institution
        </button>
      )}

      {profile?.role === "author" && (
        <>
          <button
            onClick={() => handleTabChange("submit")}
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "submit"
              ? "bg-blue-100 text-blue-700"
              : "text-gray-600 hover:text-gray-900"
              }`}
          >
            Submit
          </button>
          <button
            onClick={() => handleTabChange("submissions")}
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "submissions"
              ? "bg-blue-100 text-blue-700"
              : "text-gray-600 hover:text-gray-900"
              }`}
          >
            My Submissions
          </button>
        </>
      )}

      {(profile?.role === "editor" || profile?.role === "admin") && (
        <button
          onClick={() => handleTabChange("editor")}
          className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "editor"
            ? "bg-blue-100 text-blue-700"
            : "text-gray-600 hover:text-gray-900"
            }`}
        >
          Editorial
        </button>
      )}

      {profile?.role === "reviewer" && (
        <button
          onClick={() => handleTabChange("reviewer")}
          className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "reviewer"
            ? "bg-blue-100 text-blue-700"
            : "text-gray-600 hover:text-gray-900"
            }`}
        >
          Reviews
        </button>
      )}
    </>
  );
}

function Content({ activeTab, articleId }: { activeTab: TabType; articleId: Id<"articles"> | null }) {
  const loggedInUser = useQuery(api.auth.loggedInUser);
  const profile = useQuery(api.profiles.getCurrentProfile);

  if (activeTab === "home") {
    return <HomePage />;
  }

  if (activeTab === "journals") {
    return <JournalsPage />;
  }

  if (activeTab === "browse") {
    return <BrowsePage />;
  }

  if (activeTab === "subscription") {
    return <SubscriptionPage />;
  }

  if (activeTab === "article" && articleId) {
    return <ArticleDetailPage articleId={articleId} />;
  }

  if (loggedInUser === undefined || (loggedInUser && profile === undefined)) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <Unauthenticated>
        <div className="max-w-md mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Welcome to ScholarPress
            </h2>
            <p className="text-lg text-gray-600">
              The premier platform for scholarly publishing and research discovery
            </p>
          </div>
          <SignInForm />
          <div className="mt-8">
            <InstitutionalLogin />
          </div>
        </div>
      </Unauthenticated>

      <Authenticated>
        {!profile ? (
          <ProfileSetup />
        ) : (
          <>
            {activeTab === "dashboard" && <Dashboard />}
            {activeTab === "institutional" && <InstitutionalDashboard />}
            {activeTab === "submit" && profile.role === "author" && <ManuscriptSubmission />}
            {activeTab === "submissions" && profile.role === "author" && <SubmissionsPage />}
            {activeTab === "editor" && (profile.role === "editor" || profile.role === "admin") && <EditorDashboard />}
            {activeTab === "reviewer" && profile.role === "reviewer" && <ReviewerDashboard />}
          </>
        )}
      </Authenticated>
    </div>
  );
}
