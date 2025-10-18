import { useState, useEffect } from "react";
import { useMutation, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

type UserType = "individual" | "institutional";

export function ProfileSetup() {
  const [formData, setFormData] = useState({
    role: "author" as "author" | "editor" | "reader" | "admin",
    firstName: "",
    lastName: "",
    affiliation: "",
    orcid: "",
    bio: "",
    expertise: [] as string[],
    googleScholarId: "",
    researchGateId: "",
  });
  const [expertiseInput, setExpertiseInput] = useState("");
  const [isValidatingOrcid, setIsValidatingOrcid] = useState(false);
  const [userType, setUserType] = useState<UserType>("individual");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const createProfile = useMutation(api.profiles.createProfile);
  const validateOrcid = useAction(api.integrations.validateOrcidId);

  // Load stored user data from sign-up
  useEffect(() => {
    const storedData = localStorage.getItem("pendingUserData");
    if (storedData) {
      try {
        const userData = JSON.parse(storedData);
        setFormData(prev => ({
          ...prev,
          firstName: userData.firstName || "",
          lastName: userData.lastName || "",
          affiliation: userData.affiliation || "",
        }));
        setUserType(userData.userType || "individual");

        // Clear the stored data
        localStorage.removeItem("pendingUserData");
      } catch (error) {
        console.error("Error parsing stored user data:", error);
      }
    }
  }, []);

  const handleOrcidValidation = async () => {
    if (!formData.orcid) return;

    setIsValidatingOrcid(true);
    try {
      const result = await validateOrcid({ orcidId: formData.orcid });
      if (result.valid) {
        toast.success("ORCID ID validated successfully!");
        if (result.name && !formData.firstName && !formData.lastName) {
          const nameParts = result.name.split(' ');
          setFormData({
            ...formData,
            firstName: nameParts[0] || "",
            lastName: nameParts.slice(1).join(' ') || "",
            affiliation: result.affiliation || formData.affiliation,
          });
        }
      } else {
        toast.error(result.error || "Invalid ORCID ID");
      }
    } catch (error) {
      toast.error("Failed to validate ORCID ID");
    } finally {
      setIsValidatingOrcid(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = "First name is required";
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = "Last name is required";
    }

    if (userType === "institutional" && !formData.affiliation.trim()) {
      newErrors.affiliation = "Affiliation is required for institutional accounts";
    }

    if (formData.orcid && !/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(formData.orcid)) {
      newErrors.orcid = "ORCID ID must be in format 0000-0000-0000-0000";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      await createProfile({
        role: formData.role,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        affiliation: formData.affiliation.trim() || undefined,
        orcid: formData.orcid.trim() || undefined,
        bio: formData.bio.trim() || undefined,
        expertise: formData.expertise.length > 0 ? formData.expertise : undefined,
        googleScholarId: formData.googleScholarId.trim() || undefined,
        researchGateId: formData.researchGateId.trim() || undefined,
      });
      toast.success("Profile created successfully!");
    } catch (error: any) {
      const errorMessage = error.message || "Failed to create profile";
      toast.error(errorMessage);
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const addExpertise = () => {
    if (expertiseInput.trim() && !formData.expertise.includes(expertiseInput.trim())) {
      setFormData({
        ...formData,
        expertise: [...formData.expertise, expertiseInput.trim()],
      });
      setExpertiseInput("");
    }
  };

  const removeExpertise = (expertise: string) => {
    setFormData({
      ...formData,
      expertise: formData.expertise.filter(e => e !== expertise),
    });
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Complete Your Profile</h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Account Type Display */}
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-blue-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-sm font-medium text-blue-800">
                  Account Type: {userType === "individual" ? "Individual" : "Institutional"}
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  {userType === "individual"
                    ? "Personal research account for individual researchers"
                    : "Organization account for institutional users"
                  }
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                First Name *
              </label>
              <input
                type="text"
                value={formData.firstName}
                onChange={(e) => {
                  setFormData({ ...formData, firstName: e.target.value });
                  if (errors.firstName) setErrors({ ...errors, firstName: "" });
                }}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.firstName ? "border-red-500" : "border-gray-300"
                  }`}
                required
              />
              {errors.firstName && (
                <p className="text-red-500 text-xs mt-1">{errors.firstName}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Last Name *
              </label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) => {
                  setFormData({ ...formData, lastName: e.target.value });
                  if (errors.lastName) setErrors({ ...errors, lastName: "" });
                }}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.lastName ? "border-red-500" : "border-gray-300"
                  }`}
                required
              />
              {errors.lastName && (
                <p className="text-red-500 text-xs mt-1">{errors.lastName}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Primary Role *
            </label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="author">Author - Submit and publish research articles</option>
              <option value="reader">Reader - Access and read published content</option>
              <option value="editor">Editor - Review and manage submissions</option>
              {userType === "institutional" && (
                <option value="admin">Administrator - Manage institutional access</option>
              )}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              {userType === "individual"
                ? "Choose your primary role. You can request additional permissions later."
                : "Institutional users can have administrative privileges for managing organization access."
              }
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Affiliation {userType === "institutional" && "*"}
            </label>
            <input
              type="text"
              value={formData.affiliation}
              onChange={(e) => {
                setFormData({ ...formData, affiliation: e.target.value });
                if (errors.affiliation) setErrors({ ...errors, affiliation: "" });
              }}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.affiliation ? "border-red-500" : "border-gray-300"
                }`}
              placeholder="University or Institution"
              required={userType === "institutional"}
            />
            {errors.affiliation && (
              <p className="text-red-500 text-xs mt-1">{errors.affiliation}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              ORCID ID
              <span className="text-xs text-gray-500 ml-2">(e.g., 0000-0000-0000-0000)</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={formData.orcid}
                onChange={(e) => {
                  setFormData({ ...formData, orcid: e.target.value });
                  if (errors.orcid) setErrors({ ...errors, orcid: "" });
                }}
                className={`flex-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.orcid ? "border-red-500" : "border-gray-300"
                  }`}
                placeholder="0000-0000-0000-0000"
              />
              <button
                type="button"
                onClick={handleOrcidValidation}
                disabled={!formData.orcid || isValidatingOrcid}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isValidatingOrcid ? "Validating..." : "Validate"}
              </button>
            </div>
            {errors.orcid && (
              <p className="text-red-500 text-xs mt-1">{errors.orcid}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Google Scholar ID
              </label>
              <input
                type="text"
                value={formData.googleScholarId}
                onChange={(e) => setFormData({ ...formData, googleScholarId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Scholar profile ID"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ResearchGate ID
              </label>
              <input
                type="text"
                value={formData.researchGateId}
                onChange={(e) => setFormData({ ...formData, researchGateId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="ResearchGate profile ID"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Bio
            </label>
            <textarea
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Brief description of your research interests and background"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Areas of Expertise
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={expertiseInput}
                onChange={(e) => setExpertiseInput(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Machine Learning, Biology, Physics"
                onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addExpertise())}
              />
              <button
                type="button"
                onClick={addExpertise}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.expertise.map((expertise) => (
                <span
                  key={expertise}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                >
                  {expertise}
                  <button
                    type="button"
                    onClick={() => removeExpertise(expertise)}
                    className="ml-2 text-blue-600 hover:text-blue-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Creating Profile...
              </div>
            ) : (
              "Create Profile"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
