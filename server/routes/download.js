import express from "express";
import { downloadVideo, checkDownloadEligibility, getUserDownloads, deleteDownload } from "../controllers/download.js";

const router = express.Router();

// Check if download is allowed
router.post("/check/:videoId", checkDownloadEligibility);

// Download a video
router.post("/:videoId", downloadVideo);

// Get user's download history
router.get("/user/:userId", getUserDownloads);

// Delete download
router.delete("/:downloadId", deleteDownload);

export default router;
