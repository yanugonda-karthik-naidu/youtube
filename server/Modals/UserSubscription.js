import mongoose from "mongoose";

const userSubscriptionSchema = mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
      unique: true,
    },
    subscriptionType: {
      type: String,
      enum: ['free', 'premium_monthly', 'premium_yearly'],
      default: 'free',
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'cancelled'],
      default: 'active',
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
    },
    limits: {
      downloadsPerDay: {
        type: Number,
        default: 1, // Free users: 1 download per day
      },
      maxDownloads: {
        type: Number,
        default: -1, // -1 means unlimited for premium
      },
      maxVideos: {
        type: Number,
        default: -1, // -1 means unlimited
      },
    },
    usage: {
      downloadsToday: {
        type: Number,
        default: 0,
      },
      lastDownloadReset: {
        type: Date,
        default: Date.now,
      },
      totalDownloads: {
        type: Number,
        default: 0,
      },
    },
    paymentHistory: [{
      paymentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "payment",
      },
      amount: Number,
      date: {
        type: Date,
        default: Date.now,
      },
    }],
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
userSubscriptionSchema.index({ status: 1, endDate: 1 });

// Pre-save middleware to update limits based on subscription type
userSubscriptionSchema.pre('save', function(next) {
  if (this.subscriptionType === 'free') {
    this.limits.downloadsPerDay = 1;
    this.limits.maxDownloads = -1; // No total limit, just daily
  } else if (this.subscriptionType.startsWith('premium')) {
    this.limits.downloadsPerDay = -1; // Unlimited daily
    this.limits.maxDownloads = -1; // Unlimited total
  }
  next();
});

// Method to check if subscription is active
userSubscriptionSchema.methods.isActive = function() {
  return this.status === 'active' &&
         (!this.endDate || new Date() < this.endDate);
};

// Method to check if user can download
userSubscriptionSchema.methods.canDownload = function() {
  // Check limits
  if (this.limits.downloadsPerDay > 0 &&
      this.usage.downloadsToday >= this.limits.downloadsPerDay) {
    return false;
  }

  if (this.limits.maxDownloads > 0 &&
      this.usage.totalDownloads >= this.limits.maxDownloads) {
    return false;
  }

  return true;
};

// Method to record a download
userSubscriptionSchema.methods.recordDownload = function() {
  // Reset daily counter if it's a new day
  const now = new Date();
  const lastReset = new Date(this.usage.lastDownloadReset);
  const isNewDay = now.getUTCFullYear() !== lastReset.getUTCFullYear() ||
                   now.getUTCMonth() !== lastReset.getUTCMonth() ||
                   now.getUTCDate() !== lastReset.getUTCDate();

  if (isNewDay) {
    this.usage.downloadsToday = 0;
    this.usage.lastDownloadReset = now;
  }

  this.usage.downloadsToday += 1;
  this.usage.totalDownloads += 1;
  return this.save();
};

export default mongoose.model("usersubscription", userSubscriptionSchema);
