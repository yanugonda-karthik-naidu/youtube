import React, { useState } from "react";
import { Button } from "./ui/button";
import axiosInstance from "@/lib/axiosinstance";
import { useUser } from "@/lib/AuthContext";

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface PremiumUpgradeProps {
  onClose: () => void;
  onSuccess?: () => void;
}

const PremiumUpgrade: React.FC<PremiumUpgradeProps> = ({ onClose, onSuccess }) => {
  const { user, refreshUser } = useUser();
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(false);

  const plans = {
    monthly: {
      name: 'Monthly Plan',
      price: 99,
      duration: '1 Month',
      savings: null
    },
    yearly: {
      name: 'Yearly Plan',
      price: 999,
      duration: '1 Year',
      savings: 'Save ₹189 (16% off)'
    }
  };

  const handlePayment = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Create Razorpay order
      const response = await axiosInstance.post('/payment/create-order', {
        userId: user._id,
        subscriptionType: selectedPlan
      });

      const { orderId, amount, currency, key } = response.data;

      // Check if this is a mock order (for development/testing)
      const isMockOrder = orderId.startsWith('order_mock_');

      if (isMockOrder) {
        // For mock orders, simulate successful payment immediately
        try {
          const verifyResponse = await axiosInstance.post('/payment/verify', {
            razorpay_order_id: orderId,
            razorpay_payment_id: `pay_mock_${Date.now()}`,
            razorpay_signature: 'mock_signature',
            userId: user._id
          });

          alert('Payment successful! You now have premium access.');
          refreshUser?.();
          onSuccess?.();
          onClose();
        } catch (error) {
          console.error('Payment verification failed:', error);
          alert('Payment verification failed. Please contact support.');
        }
      } else {
        // Initialize Razorpay for real payments
        const options = {
          key: key,
          amount: amount,
          currency: currency,
          name: 'YouTube Clone',
          description: `Premium Subscription - ${plans[selectedPlan].name}`,
          order_id: orderId,
          handler: async function (response: any) {
            try {
              // Verify payment
              const verifyResponse = await axiosInstance.post('/payment/verify', {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                userId: user._id
              });

              alert('Payment successful! You now have premium access.');
              refreshUser?.();
              onSuccess?.();
              onClose();
            } catch (error) {
              console.error('Payment verification failed:', error);
              alert('Payment verification failed. Please contact support.');
            }
          },
          prefill: {
            name: user.name,
            email: user.email,
          },
          theme: {
            color: '#F97316',
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
      }
    } catch (error) {
      console.error('Payment initialization failed:', error);
      alert('Failed to initialize payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md mx-4">
        <div className="p-6 border-b">
          <h2 className="text-xl font-semibold text-center">Upgrade to Premium</h2>
          <p className="text-gray-600 text-center mt-2">
            Get unlimited downloads and premium features
          </p>
        </div>
        <div className="p-6 space-y-4">
          <div className="text-center text-sm text-gray-600 mb-4">
            You've reached your daily download limit. Upgrade to Premium for unlimited downloads!
          </div>

          {/* Plan Selection */}
          <div className="space-y-3">
            {Object.entries(plans).map(([key, plan]) => (
              <div
                key={key}
                className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                  selectedPlan === key
                    ? 'border-orange-500 bg-orange-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setSelectedPlan(key as 'monthly' | 'yearly')}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-medium">{plan.name}</h3>
                    <p className="text-sm text-gray-600">{plan.duration}</p>
                    {plan.savings && (
                      <span className="inline-block bg-gray-200 text-gray-700 text-xs px-2 py-1 rounded mt-1">
                        {plan.savings}
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold">₹{plan.price}</div>
                    <div className="text-sm text-gray-500">
                      {key === 'monthly' ? 'per month' : 'per year'}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Benefits */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium mb-2">Premium Benefits:</h4>
            <ul className="text-sm space-y-1">
              <li>✓ Unlimited video downloads</li>
              <li>✓ No daily download limits</li>
              <li>✓ Offline video access</li>
              <li>✓ Ad-free experience</li>
              <li>✓ Priority support</li>
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              className="flex-1"
              onClick={onClose}
              disabled={loading}
            >
              Maybe Later
            </Button>
            <Button
              className="flex-1"
              onClick={handlePayment}
              disabled={loading}
            >
              {loading ? 'Processing...' : `Upgrade for ₹${plans[selectedPlan].price}`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PremiumUpgrade;
