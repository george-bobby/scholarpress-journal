import { useState } from "react";
import { useMutation, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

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

  const createProfile = useMutation(api.profiles.createProfile);
  const validateOrcid = useAction(api.integrations.validateOrcidId);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.firstName || !formData.lastName) {
      toast.error("First name and last name are required");
      return;
    }

    try {
      await createProfile({
        role: formData.role,
        firstName: formData.firstName,
        lastName: formData.lastName,
        affiliation: formData.affiliation || undefined,
        orcid: formData.orcid || undefined,
        bio: formData.bio || undefined,
        expertise: formData.expertise.length > 0 ? formData.expertise : undefined,
        googleScholarId: formData.googleScholarId || undefined,
        researchGateId: formData.researchGateId || undefined,
      });
      toast.success("Profile created successfully!");
    } catch (error) {
      toast.error("Failed to create profile");
      console.error(error);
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                First Name *
              </label>
              <input
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Last Name *
              </label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Role *
            </label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="author">Author</option>
              <option value="reader">Reader</option>
              <option value="editor">Editor</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Affiliation
            </label>
            <input
              type="text"
              value={formData.affiliation}
              onChange={(e) => setFormData({ ...formData, affiliation: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="University or Institution"
            />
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
                onChange={(e) => setFormData({ ...formData, orcid: e.target.value })}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
          >
            Create Profile
          </button>
        </form>
      </div>
    </div>
  );
}
