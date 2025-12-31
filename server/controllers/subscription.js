import UserSubscription from "../Modals/UserSubscription.js";
import UserActivity from "../Modals/UserActivity.js";
import User from "../Modals/Auth.js";

export const getUserSubscription = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Get or create user subscription
    let subscription = await UserSubscription.findOne({ userId });
    if (!subscription) {
      subscription = new UserSubscription({ userId });
      await subscription.save();
    }

    // Check if subscription has expired and update status
    if (subscription.endDate && new Date() > subscription.endDate && subscription.status === 'active') {
      subscription.status = 'expired';
      subscription.subscriptionType = 'free';
      await subscription.save();
    }

    res.status(200).json({
      subscription,
      isActive: subscription.isActive(),
      canDownload: subscription.canDownload(),
    });
  } catch (error) {
    console.error('Get user subscription error:', error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateUserSubscription = async (req, res) => {
  try {
    const { userId, subscriptionType, status, endDate } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Get or create user subscription
    let subscription = await UserSubscription.findOne({ userId });
    if (!subscription) {
      subscription = new UserSubscription({ userId });
    }

    // Update subscription fields
    if (subscriptionType) {
      subscription.subscriptionType = subscriptionType;
    }
    if (status) {
      subscription.status = status;
    }
    if (endDate) {
      subscription.endDate = new Date(endDate);
    }

    // Reset usage counters for new subscriptions
    if (subscriptionType && subscriptionType !== 'free') {
      subscription.usage.downloadsToday = 0;
      subscription.usage.lastDownloadReset = new Date();
    }

    await subscription.save();

    res.status(200).json({
      message: "Subscription updated successfully",
      subscription,
    });
  } catch (error) {
    console.error('Update user subscription error:', error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const checkDownloadEligibility = async (req, res) => {
  try {
    const { videoId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    // Get user subscription
    let subscription = await UserSubscription.findOne({ userId });
    if (!subscription) {
      subscription = new UserSubscription({ userId });
      await subscription.save();
    }

    // Check if subscription is active
    if (!subscription.isActive()) {
      return res.status(200).json({
        allowed: false,
        message: "Your subscription has expired. Please renew to continue downloading videos.",
        upgradeRequired: true,
        subscriptionRequired: true
      });
    }

    // Check if user can download based on limits
    if (!subscription.canDownload()) {
      const message = subscription.subscriptionType === 'free'
        ? "Daily download limit reached. You can download only 1 video per day as a free user. Upgrade to premium for unlimited downloads."
        : "Download limit reached. Please check your subscription limits.";

      return res.status(200).json({
        allowed: false,
        message,
        upgradeRequired: subscription.subscriptionType === 'free',
        subscriptionRequired: true
      });
    }

    // Download is allowed
    res.status(200).json({ allowed: true });
  } catch (error) {
    console.error('Check download eligibility error:', error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const recordActivity = async (req, res) => {
  try {
    const { userId, activityType, videoId, metadata } = req.body;

    if (!userId || !activityType) {
      return res.status(400).json({ message: "User ID and activity type are required" });
    }

    // Get user subscription to determine if it's premium activity
    let subscription = await UserSubscription.findOne({ userId });
    const isPremiumActivity = subscription && subscription.isActive() && subscription.subscriptionType !== 'free';

    // Record activity
    const activity = new UserActivity({
      userId,
      activityType,
      videoId,
      metadata,
      isPremiumActivity,
    });

    await activity.save();

    res.status(200).json({
      message: "Activity recorded successfully",
      activity,
    });
  } catch (error) {
    console.error('Record activity error:', error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getUserActivity = async (req, res) => {
  try {
    const { userId } = req.params;
    const { activityType, limit = 50 } = req.query;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    // Build query
    const query = { userId };
    if (activityType) {
      query.activityType = activityType;
    }

    const activities = await UserActivity.find(query)
      .populate('videoId', 'videotitle title')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.status(200).json(activities);
  } catch (error) {
    console.error('Get user activity error:', error);
    res.status(500).json({ message: "Internal server error" });
  }
};
