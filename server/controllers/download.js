import Download from "../Modals/download.js";
import User from "../Modals/Auth.js";
import Video from "../Modals/video.js";
import UserSubscription from "../Modals/UserSubscription.js";
import UserActivity from "../Modals/UserActivity.js";
import fs from "fs";
import path from "path";

export const downloadVideo = async (req, res) => {
  try {
    const { videoId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if video exists
    const video = await Video.findById(videoId);
    if (!video) {
      return res.status(404).json({ message: "Video not found" });
    }

    // Check if video has a file path
    if (!video.filepath) {
      return res.status(404).json({
        message: "Video file path not found. The video may not have been uploaded properly.",
        videoId: videoId
      });
    }

    // Get or create user subscription
    let subscription = await UserSubscription.findOne({ userId });
    if (!subscription) {
      subscription = new UserSubscription({ userId });
      await subscription.save();
    }

    // Check if subscription is active
    if (!subscription.isActive()) {
      return res.status(403).json({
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

      return res.status(403).json({
        message,
        upgradeRequired: subscription.subscriptionType === 'free',
        subscriptionRequired: true
      });
    }

    // Check if user has already downloaded this video
    const existingDownload = await Download.findOne({ userId, videoId });
    if (existingDownload) {
      // Return existing download info instead of creating a new one
      return res.status(200).json({
        message: "Video already downloaded",
        downloadId: existingDownload._id
      });
    }

    // Record the download in subscription
    await subscription.recordDownload();

    // Record activity
    const activity = new UserActivity({
      userId,
      activityType: 'download',
      videoId,
      isPremiumActivity: subscription.subscriptionType !== 'free'
    });
    await activity.save();

    // Create download record
    const download = new Download({
      userId,
      videoId
    });
    await download.save();

    // Get video file path - filepath should be just the filename in uploads directory
    const videoPath = path.join(process.cwd(), 'uploads', video.filepath);

    console.log('Video file path:', videoPath);
    console.log('Video filepath from DB:', video.filepath);

    // Check if file exists
    if (!fs.existsSync(videoPath)) {
      // Try alternative path - just the filename in uploads
      const filename = path.basename(video.filepath);
      const altPath = path.join(process.cwd(), 'uploads', filename);
      console.log('Trying alternative path:', altPath);

      if (fs.existsSync(altPath)) {
        videoPath = altPath;
      } else {
        console.error('Video file not found at path:', videoPath);
        return res.status(404).json({
          message: "Video file not found on server. The video may have been deleted or moved.",
          filepath: video.filepath,
          searchedPaths: [videoPath, altPath]
        });
      }
    }

    // Set headers for download
    const filename = `${video.videotitle || video.title || 'video'}.mp4`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'video/mp4');

    // Stream the file
    const fileStream = fs.createReadStream(videoPath);

    fileStream.on('error', (error) => {
      console.error('Error streaming file:', error);
      if (!res.headersSent) {
        res.status(500).json({ message: "Error downloading video" });
      }
    });

    fileStream.on('open', () => {
      fileStream.pipe(res);
    });

    // Handle client disconnect
    res.on('close', () => {
      fileStream.destroy();
    });

  } catch (error) {
    console.error('Download error:', error);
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

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if video exists
    const video = await Video.findById(videoId);
    if (!video) {
      return res.status(404).json({ message: "Video not found" });
    }

    // Get or create user subscription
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

export const getUserDownloads = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const downloads = await Download.find({ userId })
      .populate('videoId')
      .sort({ createdAt: -1 });

    res.status(200).json(downloads);
  } catch (error) {
    console.error('Get downloads error:', error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteDownload = async (req, res) => {
  try {
    const { downloadId } = req.params;

    if (!downloadId) {
      return res.status(400).json({ message: "Download ID is required" });
    }

    const download = await Download.findByIdAndDelete(downloadId);

    if (!download) {
      return res.status(404).json({ message: "Download not found" });
    }

    res.status(200).json({ message: "Download deleted successfully" });
  } catch (error) {
    console.error('Delete download error:', error);
    res.status(500).json({ message: "Internal server error" });
  }
};
