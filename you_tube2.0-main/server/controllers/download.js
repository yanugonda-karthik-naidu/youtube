import download from "../Modals/download.js";
import videofiles from "../Modals/video.js";
import user from "../Modals/Auth.js";
import mongoose from "mongoose";
import path from "path";
import fs from "fs";

export const downloadVideo = async (req, res) => {
  const { videoId } = req.params;
  const { userId } = req.body;

  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    return res.status(404).send("Video unavailable");
  }

  try {
    const video = await videofiles.findById(videoId);
    if (!video) {
      return res.status(404).send("Video not found");
    }

    // Check if already downloaded
    const existingDownload = await download.findOne({ userId, videoId });
    if (existingDownload) {
      return res.status(400).json({ message: "Video already downloaded" });
    }

    // Save download record
    const downloadRecord = new download({ userId, videoId });
    await downloadRecord.save();

    // Get video file path
    const videoPath = path.join(process.cwd(), video.filepath);

    // Check if file exists
    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({ message: "Video file not found" });
    }

    // Set headers for download
    res.setHeader('Content-Disposition', `attachment; filename="${video.filename}"`);
    res.setHeader('Content-Type', video.filetype);

    // Stream the file
    const fileStream = fs.createReadStream(videoPath);
    fileStream.pipe(res);

  } catch (error) {
    console.error("Error downloading video:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const getUserDownloads = async (req, res) => {
  const { userId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(404).send("User unavailable");
  }

  try {
    const downloads = await download.find({ userId }).populate('videoId').sort({ downloadedAt: -1 });
    return res.status(200).json(downloads);
  } catch (error) {
    console.error("Error fetching downloads:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
