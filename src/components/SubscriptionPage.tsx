import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function SubscriptionPage() {
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const plans = useQuery(api.subscriptions.getSubscriptionPlans);
  const currentSubscription = useQuery(api.subscriptions.getCurrentSubscription);
  const createSubscription = useMutation(api.subscriptions.createSubscription);
  const cancelSubscription = useMutation(api.subscriptions.cancelSubscription);

  const initializeRazorpay = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleSubscribe = async (planId: string, price: number) => {
    if (planId === "free") {
      toast.info("You're already on the free plan!");
      return;
    }

    setIsProcessing(true);
    setSelectedPlan(planId);

    try {
      const res = await initializeRazorpay();
      if (!res) {
        toast.error("Razorpay SDK failed to load");
        return;
      }

      const options = {
        key: "rzp_test_RELuxFZ60AjYX5",
        amount: price,
        currency: "INR",
        name: "ScholarPress",
        description: `${planId.charAt(0).toUpperCase() + planId.slice(1)} Subscription`,
        handler: async function (response: any) {
          try {
            await createSubscription({
              planType: planId as any,
              paymentId: response.razorpay_payment_id,
            });
            toast.success("Subscription activated successfully!");
          } catch (error) {
            toast.error("Failed to activate subscription");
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
    } catch (error) {
      toast.error("Payment failed");
    } finally {
      setIsProcessing(false);
      setSelectedPlan(null);
    }
  };

  const handleCancelSubscription = async () => {
    try {
      await cancelSubscription();
      toast.success("Subscription cancelled successfully");
    } catch (error) {
      toast.error("Failed to cancel subscription");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Choose Your Plan</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Unlock premium features and get unlimited access to scholarly content
          </p>
        </div>

        {/* Current Subscription */}
        {currentSubscription && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold text-blue-900">Current Subscription</h3>
                <p className="text-blue-700">
                  {currentSubscription.planType.charAt(0).toUpperCase() + currentSubscription.planType.slice(1)} Plan
                </p>
                <p className="text-sm text-blue-600">
                  Expires: {new Date(currentSubscription.endDate).toLocaleDateString()}
                </p>
              </div>
              <button
                onClick={handleCancelSubscription}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
              >
                Cancel Subscription
              </button>
            </div>
          </div>
        )}

        {/* Pricing Plans */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {plans?.map((plan) => (
            <div
              key={plan.id}
              className={`bg-white rounded-lg shadow-md p-6 relative ${
                plan.id === "premium" ? "ring-2 ring-blue-500" : ""
              }`}
            >
              {plan.id === "premium" && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="text-center mb-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {plan.price === 0 ? "Free" : `₹${plan.price / 100}`}
                </div>
                {plan.price > 0 && (
                  <div className="text-sm text-gray-500">per month</div>
                )}
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <svg className="w-5 h-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-sm text-gray-600">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSubscribe(plan.id, plan.price)}
                disabled={
                  isProcessing ||
                  (currentSubscription?.planType === plan.id && currentSubscription?.status === "active") ||
                  (plan.id === "free" && !currentSubscription)
                }
                className={`w-full py-3 px-4 rounded-md font-medium transition-colors ${
                  currentSubscription?.planType === plan.id && currentSubscription?.status === "active"
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : plan.id === "premium"
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "bg-gray-900 text-white hover:bg-gray-800"
                } ${isProcessing && selectedPlan === plan.id ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                {isProcessing && selectedPlan === plan.id
                  ? "Processing..."
                  : currentSubscription?.planType === plan.id && currentSubscription?.status === "active"
                  ? "Current Plan"
                  : plan.id === "free"
                  ? "Free Plan"
                  : "Subscribe Now"}
              </button>
            </div>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">Frequently Asked Questions</h2>
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="font-semibold text-gray-900 mb-2">Can I cancel my subscription anytime?</h3>
              <p className="text-gray-600">
                Yes, you can cancel your subscription at any time. You'll continue to have access to premium features until the end of your billing period.
              </p>
            </div>
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="font-semibold text-gray-900 mb-2">What payment methods do you accept?</h3>
              <p className="text-gray-600">
                We accept all major credit cards, debit cards, and digital wallets through our secure payment partner Razorpay.
              </p>
            </div>
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="font-semibold text-gray-900 mb-2">Is there a free trial?</h3>
              <p className="text-gray-600">
                Our free plan gives you access to open access articles and basic features. You can upgrade to a paid plan anytime to unlock premium features.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
