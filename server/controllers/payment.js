import Razorpay from "razorpay";
import crypto from "crypto";
import Payment from "../Modals/payment.js";
import User from "../Modals/Auth.js";
import UserSubscription from "../Modals/UserSubscription.js";

// Initialize Razorpay with fallback test credentials for development
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_your_test_key_id",
  key_secret: process.env.RAZORPAY_KEY_SECRET || "your_test_key_secret",
});

export const createOrder = async (req, res) => {
  try {
    const { userId, subscriptionType } = req.body;

    if (!userId || !subscriptionType) {
      return res.status(400).json({ message: "User ID and subscription type are required" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Define pricing
    const prices = {
      monthly: 99, // ₹99 per month
      yearly: 999  // ₹999 per year
    };

    const amount = prices[subscriptionType];
    if (!amount) {
      return res.status(400).json({ message: "Invalid subscription type" });
    }

    // For development/testing, create mock order instead of calling Razorpay
    const mockOrderId = `order_mock_${userId}_${Date.now()}`;
    const mockOrder = {
      id: mockOrderId,
      amount: amount * 100, // amount in paisa
      currency: "INR",
      receipt: `receipt_${userId}_${Date.now()}`,
    };

    // Save payment record
    const payment = new Payment({
      userId,
      razorpayOrderId: mockOrder.id,
      amount,
      subscriptionType,
    });
    await payment.save();

    res.status(200).json({
      orderId: mockOrder.id,
      amount: mockOrder.amount,
      currency: mockOrder.currency,
      key: process.env.RAZORPAY_KEY_ID || "rzp_test_mock_key",
    });
  } catch (error) {
    console.error("Create order error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userId } = req.body;

    // Check if this is a mock order (for development/testing)
    const isMockOrder = razorpay_order_id.startsWith('order_mock_');

    if (!isMockOrder) {
      // Verify signature for real payments
      const sign = razorpay_order_id + "|" + razorpay_payment_id;
      const expectedSign = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(sign.toString())
        .digest("hex");

      if (razorpay_signature !== expectedSign) {
        return res.status(400).json({ message: "Invalid signature" });
      }
    }

    // Update payment status
    const payment = await Payment.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      {
        razorpayPaymentId: razorpay_payment_id,
        status: "paid",
      },
      { new: true }
    );

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    // Update user subscription in both User and UserSubscription models
    const subscriptionDuration = payment.subscriptionType === "monthly" ? 30 : 365;
    const subscriptionEndDate = new Date();
    subscriptionEndDate.setDate(subscriptionEndDate.getDate() + subscriptionDuration);

    // Update legacy User model for backward compatibility
    await User.findByIdAndUpdate(userId, {
      subscriptionStatus: "premium",
      subscriptionStartDate: new Date(),
      subscriptionEndDate,
    });

    // Update or create UserSubscription record
    const subscriptionType = payment.subscriptionType === "monthly" ? "premium_monthly" : "premium_yearly";
    let userSubscription = await UserSubscription.findOne({ userId });

    if (userSubscription) {
      // Update existing subscription
      userSubscription.subscriptionType = subscriptionType;
      userSubscription.status = 'active';
      userSubscription.startDate = new Date();
      userSubscription.endDate = subscriptionEndDate;
      userSubscription.usage.downloadsToday = 0;
      userSubscription.usage.lastDownloadReset = new Date();
      userSubscription.paymentHistory.push({
        paymentId: payment._id,
        amount: payment.amount,
        date: new Date(),
      });
      await userSubscription.save();
    } else {
      // Create new subscription
      userSubscription = new UserSubscription({
        userId,
        subscriptionType,
        status: 'active',
        startDate: new Date(),
        endDate: subscriptionEndDate,
        paymentHistory: [{
          paymentId: payment._id,
          amount: payment.amount,
          date: new Date(),
        }],
      });
      await userSubscription.save();
    }

    // Update payment with subscription dates
    payment.subscriptionStartDate = new Date();
    payment.subscriptionEndDate = subscriptionEndDate;
    await payment.save();

    res.status(200).json({
      message: "Payment verified successfully",
      subscriptionStatus: "premium",
      subscriptionEndDate,
    });
  } catch (error) {
    console.error("Verify payment error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getPaymentHistory = async (req, res) => {
  try {
    const { userId } = req.params;

    const payments = await Payment.find({ userId })
      .sort({ createdAt: -1 });

    res.status(200).json(payments);
  } catch (error) {
    console.error("Get payment history error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
