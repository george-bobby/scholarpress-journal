import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function InstitutionalDashboard() {
  const [activeTab, setActiveTab] = useState<"overview" | "members" | "subscription" | "settings">("overview");
  
  const myInstitution = useQuery(api.institutions.getMyInstitution);
  const institutionMembers = useQuery(
    api.institutions.getInstitutionMembers,
    myInstitution && myInstitution._id ? { institutionId: myInstitution._id } : "skip"
  );
  const institutionalSubscription = useQuery(
    api.institutions.getInstitutionalSubscription,
    myInstitution && myInstitution._id ? { institutionId: myInstitution._id } : "skip"
  );
  
  const approveMembership = useMutation(api.institutions.approveMembership);

  const handleApproveMember = async (membershipId: string) => {
    try {
      await approveMembership({ membershipId: membershipId as any });
      toast.success("Member approved successfully");
    } catch (error) {
      toast.error("Failed to approve member");
    }
  };

  if (!myInstitution) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">You are not associated with any institution.</p>
      </div>
    );
  }

  const isAdmin = myInstitution.membership?.role === "admin" || myInstitution.adminId === myInstitution.membership?.userId;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{myInstitution.name}</h2>
            <p className="text-gray-600">{myInstitution.type} • {myInstitution.country}</p>
            <p className="text-sm text-gray-500 mt-1">{myInstitution.domain}</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-blue-600">{myInstitution.memberCount}</div>
            <div className="text-sm text-gray-600">Members</div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { key: "overview", label: "Overview" },
              { key: "members", label: "Members" },
              { key: "subscription", label: "Subscription" },
              ...(isAdmin ? [{ key: "settings", label: "Settings" }] : []),
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.key
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{myInstitution.memberCount}</div>
                  <div className="text-sm text-blue-800">Total Members</div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {institutionMembers?.filter(m => m.status === "active").length || 0}
                  </div>
                  <div className="text-sm text-green-800">Active Members</div>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-600">
                    {institutionMembers?.filter(m => m.status === "pending").length || 0}
                  </div>
                  <div className="text-sm text-yellow-800">Pending Approvals</div>
                </div>
              </div>

              {institutionalSubscription && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2">Subscription Status</h4>
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-lg font-medium text-gray-900">
                        {institutionalSubscription.planType.replace("_", " ").toUpperCase()}
                      </span>
                      <p className="text-sm text-gray-600">
                        {institutionalSubscription.currentUsers} / {institutionalSubscription.maxUsers} users
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      institutionalSubscription.status === "active"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}>
                      {institutionalSubscription.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="mt-2 text-sm text-gray-600">
                    Expires: {new Date(institutionalSubscription.endDate).toLocaleDateString()}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "members" && (
            <div className="space-y-4">
              <h4 className="font-semibold text-gray-900">Institution Members</h4>
              
              {institutionMembers === undefined ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : institutionMembers.length === 0 ? (
                <p className="text-gray-600">No members found.</p>
              ) : (
                <div className="space-y-3">
                  {institutionMembers.map((member) => (
                    <div key={member._id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h5 className="font-medium text-gray-900">
                            {member.profile ? `${member.profile.firstName} ${member.profile.lastName}` : "Unknown User"}
                          </h5>
                          <p className="text-sm text-gray-600">{member.email}</p>
                          <p className="text-xs text-gray-500">
                            Joined: {new Date(member.joinedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            member.status === "active"
                              ? "bg-green-100 text-green-800"
                              : member.status === "pending"
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-red-100 text-red-800"
                          }`}>
                            {member.status.toUpperCase()}
                          </span>
                          {isAdmin && member.status === "pending" && (
                            <button
                              onClick={() => handleApproveMember(member._id)}
                              className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                            >
                              Approve
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "subscription" && (
            <div className="space-y-6">
              <h4 className="font-semibold text-gray-900">Subscription Management</h4>
              
              {institutionalSubscription ? (
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h5 className="text-lg font-semibold text-gray-900">
                        {institutionalSubscription.planType.replace("_", " ").toUpperCase()}
                      </h5>
                      <p className="text-gray-600">
                        Active subscription for {myInstitution.name}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      institutionalSubscription.status === "active"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}>
                      {institutionalSubscription.status.toUpperCase()}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-gray-600">Users</p>
                      <p className="text-lg font-semibold">
                        {institutionalSubscription.currentUsers} / {institutionalSubscription.maxUsers}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Renewal Date</p>
                      <p className="text-lg font-semibold">
                        {new Date(institutionalSubscription.endDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                      Upgrade Plan
                    </button>
                    <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50">
                      Manage Billing
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-600 mb-4">No active institutional subscription</p>
                  <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                    Subscribe Now
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === "settings" && isAdmin && (
            <div className="space-y-6">
              <h4 className="font-semibold text-gray-900">Institution Settings</h4>
              
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h5 className="font-medium text-gray-900 mb-4">Basic Information</h5>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Institution Name
                    </label>
                    <input
                      type="text"
                      value={myInstitution.name}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      readOnly
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Domain
                    </label>
                    <input
                      type="text"
                      value={myInstitution.domain}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      readOnly
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h5 className="font-medium text-gray-900 mb-4">Single Sign-On</h5>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">
                      {myInstitution.ssoEnabled ? "SSO is enabled" : "SSO is not configured"}
                    </p>
                  </div>
                  <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                    {myInstitution.ssoEnabled ? "Configure SSO" : "Enable SSO"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
