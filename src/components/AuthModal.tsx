import { useState, useEffect } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import { toast } from "sonner";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type AuthFlow = "signIn" | "signUp";
type UserType = "individual" | "institutional";

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { signIn } = useAuthActions();
  const [flow, setFlow] = useState<AuthFlow>("signIn");
  const [userType, setUserType] = useState<UserType>("individual");
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    firstName: "",
    lastName: "",
    affiliation: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setFormData({
        email: "",
        password: "",
        confirmPassword: "",
        firstName: "",
        lastName: "",
        affiliation: "",
      });
      setErrors({});
      setFlow("signIn");
      setUserType("individual");
    }
  }, [isOpen]);

  // Close modal on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Email validation
    if (!formData.email) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters long";
    }

    // Sign-up specific validations
    if (flow === "signUp") {
      if (!formData.confirmPassword) {
        newErrors.confirmPassword = "Please confirm your password";
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match";
      }

      if (!formData.firstName.trim()) {
        newErrors.firstName = "First name is required";
      }

      if (!formData.lastName.trim()) {
        newErrors.lastName = "Last name is required";
      }

      if (userType === "institutional" && !formData.affiliation.trim()) {
        newErrors.affiliation = "Institution/Organization is required for institutional accounts";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    setErrors({});

    try {
      const authFormData = new FormData();
      authFormData.set("email", formData.email);
      authFormData.set("password", formData.password);
      authFormData.set("flow", flow);

      // Add additional data for sign-up
      if (flow === "signUp") {
        authFormData.set("firstName", formData.firstName);
        authFormData.set("lastName", formData.lastName);
        authFormData.set("userType", userType);
        if (formData.affiliation) {
          authFormData.set("affiliation", formData.affiliation);
        }
      }

      await signIn("password", authFormData);

      // Store additional user data for profile setup if it's a sign-up
      if (flow === "signUp") {
        const userData = {
          firstName: formData.firstName,
          lastName: formData.lastName,
          userType,
          affiliation: formData.affiliation,
        };
        localStorage.setItem("pendingUserData", JSON.stringify(userData));
      }

      toast.success(
        flow === "signIn"
          ? "Successfully signed in!"
          : "Account created successfully! Please complete your profile."
      );

      onClose();
    } catch (error: any) {
      let errorMessage = "";

      if (error.message.includes("Invalid password")) {
        errorMessage = "Invalid password. Please try again.";
      } else if (error.message.includes("User already exists")) {
        errorMessage = "An account with this email already exists. Try signing in instead.";
      } else if (error.message.includes("User not found")) {
        errorMessage = "No account found with this email. Try signing up instead.";
      } else {
        errorMessage = flow === "signIn"
          ? "Could not sign in. Please check your credentials."
          : "Could not create account. Please try again.";
      }

      toast.error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">
            {flow === "signIn" ? "Sign In" : "Create Account"}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close modal"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* User Type Selection (Sign-up only) */}
            {flow === "signUp" && (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">
                  Account Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setUserType("individual")}
                    className={`p-3 border rounded-lg text-sm font-medium transition-colors ${userType === "individual"
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-300 text-gray-700 hover:border-gray-400"
                      }`}
                  >
                    <div className="text-center">
                      <div className="font-semibold">Individual</div>
                      <div className="text-xs text-gray-500 mt-1">Personal research account</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUserType("institutional")}
                    className={`p-3 border rounded-lg text-sm font-medium transition-colors ${userType === "institutional"
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-300 text-gray-700 hover:border-gray-400"
                      }`}
                  >
                    <div className="text-center">
                      <div className="font-semibold">Institutional</div>
                      <div className="text-xs text-gray-500 mt-1">Organization account</div>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Name Fields (Sign-up only) */}
            {flow === "signUp" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => handleInputChange("firstName", e.target.value)}
                    className={`auth-input-field ${errors.firstName ? "border-red-500" : ""}`}
                    placeholder="First name"
                    required
                  />
                  {errors.firstName && (
                    <p className="text-red-500 text-xs mt-1">{errors.firstName}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => handleInputChange("lastName", e.target.value)}
                    className={`auth-input-field ${errors.lastName ? "border-red-500" : ""}`}
                    placeholder="Last name"
                    required
                  />
                  {errors.lastName && (
                    <p className="text-red-500 text-xs mt-1">{errors.lastName}</p>
                  )}
                </div>
              </div>
            )}

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                className={`auth-input-field ${errors.email ? "border-red-500" : ""}`}
                placeholder="your.email@example.com"
                required
              />
              {errors.email && (
                <p className="text-red-500 text-xs mt-1">{errors.email}</p>
              )}
            </div>

            {/* Affiliation (Sign-up + Institutional only) */}
            {flow === "signUp" && userType === "institutional" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Institution/Organization
                </label>
                <input
                  type="text"
                  value={formData.affiliation}
                  onChange={(e) => handleInputChange("affiliation", e.target.value)}
                  className={`auth-input-field ${errors.affiliation ? "border-red-500" : ""}`}
                  placeholder="University or Organization name"
                  required
                />
                {errors.affiliation && (
                  <p className="text-red-500 text-xs mt-1">{errors.affiliation}</p>
                )}
              </div>
            )}

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange("password", e.target.value)}
                className={`auth-input-field ${errors.password ? "border-red-500" : ""}`}
                placeholder="Enter your password"
                required
              />
              {errors.password && (
                <p className="text-red-500 text-xs mt-1">{errors.password}</p>
              )}
            </div>

            {/* Confirm Password (Sign-up only) */}
            {flow === "signUp" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                  className={`auth-input-field ${errors.confirmPassword ? "border-red-500" : ""}`}
                  placeholder="Confirm your password"
                  required
                />
                {errors.confirmPassword && (
                  <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>
                )}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting}
              className="auth-button"
            >
              {submitting ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {flow === "signIn" ? "Signing in..." : "Creating account..."}
                </div>
              ) : (
                flow === "signIn" ? "Sign In" : "Create Account"
              )}
            </button>

            {/* Switch Flow */}
            <div className="text-center text-sm text-gray-600">
              <span>
                {flow === "signIn"
                  ? "Don't have an account? "
                  : "Already have an account? "}
              </span>
              <button
                type="button"
                onClick={() => {
                  setFlow(flow === "signIn" ? "signUp" : "signIn");
                  setErrors({});
                }}
                className="text-blue-600 hover:text-blue-700 hover:underline font-medium"
              >
                {flow === "signIn" ? "Sign up" : "Sign in"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
