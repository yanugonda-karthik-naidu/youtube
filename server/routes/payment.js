import express from "express";
import { createOrder, verifyPayment, getPaymentHistory } from "../controllers/payment.js";

const router = express.Router();

// Create Razorpay order
router.post("/create-order", createOrder);

// Verify payment
router.post("/verify", verifyPayment);

// Get payment history
router.get("/history/:userId", getPaymentHistory);

export default router;
