import express from "express";
import { downloadVideo, getUserDownloads } from "../controllers/download.js";

const router = express.Router();

router.post("/:videoId", downloadVideo);
router.get("/user/:userId", getUserDownloads);

export default router;
