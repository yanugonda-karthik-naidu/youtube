import mongoose from "mongoose";

const userActivitySchema = mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    activityType: {
      type: String,
      enum: ['download', 'view', 'like', 'comment', 'upload'],
      required: true,
    },
    videoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "videofiles",
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed, // For additional data like download count, etc.
    },
    isPremiumActivity: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
userActivitySchema.index({ userId: 1, activityType: 1, createdAt: -1 });
userActivitySchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model("useractivity", userActivitySchema);
