import express from "express";
import {
  getUserSubscription,
  updateUserSubscription,
  checkDownloadEligibility,
  recordActivity,
  getUserActivity
} from "../controllers/subscription.js";

const router = express.Router();

// Get user subscription
router.get("/user/:userId", getUserSubscription);

// Update user subscription
router.post("/update", updateUserSubscription);

// Check download eligibility
router.post("/check-download/:videoId", checkDownloadEligibility);

// Record user activity
router.post("/activity", recordActivity);

// Get user activity history
router.get("/activity/:userId", getUserActivity);

export default router;
