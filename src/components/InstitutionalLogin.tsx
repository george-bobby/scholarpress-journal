import { useState } from "react";
import { useMutation, useQuery, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function InstitutionalLogin() {
  const [email, setEmail] = useState("");
  const [showInstitutions, setShowInstitutions] = useState(false);
  const [selectedInstitution, setSelectedInstitution] = useState<string>("");

  const institutions = useQuery(api.institutions.getInstitutions);
  // For now, disable SSO login until we implement it properly
  const initiateSSOLogin = async (args: any) => {
    return { success: false, error: "SSO not yet implemented" };
  };
  const joinInstitution = useMutation(api.institutions.joinInstitution);

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const emailValue = e.target.value;
    setEmail(emailValue);
    
    // Auto-detect institution from email domain
    if (emailValue.includes("@")) {
      const domain = emailValue.split("@")[1];
      const matchingInstitution = institutions?.find(inst => inst.domain === domain);
      if (matchingInstitution) {
        setSelectedInstitution(matchingInstitution._id);
      }
    }
  };

  const handleInstitutionalLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !selectedInstitution) {
      toast.error("Please enter your institutional email and select an institution");
      return;
    }

    const institution = institutions?.find(inst => inst._id === selectedInstitution);
    if (!institution) {
      toast.error("Institution not found");
      return;
    }

    const emailDomain = email.split("@")[1];
    if (emailDomain !== institution.domain) {
      toast.error("Email domain does not match selected institution");
      return;
    }

    try {
      if (institution.ssoEnabled) {
        // Use SSO login
        const result = await initiateSSOLogin({
          institutionDomain: institution.domain,
          email,
        });

        if (result.success) {
          // Redirect to SSO provider
          if ('redirectUrl' in result && typeof result.redirectUrl === 'string') {
            window.location.href = result.redirectUrl;
          }
        } else {
          toast.error(result.error || "Failed to initiate SSO login");
        }
      } else {
        // Join institution directly
        await joinInstitution({
          institutionId: selectedInstitution as any,
          email,
        });
        toast.success("Institution membership request submitted. Please wait for approval.");
      }
    } catch (error) {
      toast.error("Failed to process institutional login");
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Institutional Access</h3>
      
      <form onSubmit={handleInstitutionalLogin} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Institutional Email
          </label>
          <input
            type="email"
            value={email}
            onChange={handleEmailChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="your.email@university.edu"
            required
          />
          <p className="text-xs text-gray-500 mt-1">
            Use your institutional email address to access your organization's subscription
          </p>
        </div>

        {email.includes("@") && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Institution
            </label>
            <select
              value={selectedInstitution}
              onChange={(e) => setSelectedInstitution(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Select your institution</option>
              {institutions?.map((institution) => (
                <option key={institution._id} value={institution._id}>
                  {institution.name} ({institution.domain})
                </option>
              ))}
            </select>
            
            {!selectedInstitution && (
              <button
                type="button"
                onClick={() => setShowInstitutions(true)}
                className="text-sm text-blue-600 hover:text-blue-700 mt-1"
              >
                Don't see your institution? View all institutions
              </button>
            )}
          </div>
        )}

        {selectedInstitution && (
          <div className="bg-blue-50 p-3 rounded-md">
            <div className="flex items-start">
              <svg className="w-5 h-5 text-blue-600 mt-0.5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-sm text-blue-800 font-medium">
                  {institutions?.find(inst => inst._id === selectedInstitution)?.ssoEnabled 
                    ? "Single Sign-On Available" 
                    : "Direct Institution Access"}
                </p>
                <p className="text-xs text-blue-700 mt-1">
                  {institutions?.find(inst => inst._id === selectedInstitution)?.ssoEnabled
                    ? "You'll be redirected to your institution's login page"
                    : "Your membership request will be reviewed by the institution administrator"}
                </p>
              </div>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={!email || !selectedInstitution}
          className="w-full px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {institutions?.find(inst => inst._id === selectedInstitution)?.ssoEnabled
            ? "Continue with SSO"
            : "Request Institution Access"}
        </button>
      </form>

      {/* Institution List Modal */}
      {showInstitutions && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-lg font-semibold text-gray-900">Available Institutions</h4>
              <button
                onClick={() => setShowInstitutions(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-3">
              {institutions?.map((institution) => (
                <div
                  key={institution._id}
                  className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer"
                  onClick={() => {
                    setSelectedInstitution(institution._id);
                    setShowInstitutions(false);
                  }}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h5 className="font-medium text-gray-900">{institution.name}</h5>
                      <p className="text-sm text-gray-600">{institution.domain}</p>
                      <p className="text-xs text-gray-500 mt-1">{institution.type} • {institution.country}</p>
                    </div>
                    {institution.ssoEnabled && (
                      <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                        SSO Enabled
                      </span>
                    )}
                  </div>
                  {institution.description && (
                    <p className="text-sm text-gray-600 mt-2">{institution.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
