import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bodyParser from "body-parser";
import mongoose from "mongoose";
import userroutes from "./routes/auth.js";
import videoroutes from "./routes/video.js";
import likeroutes from "./routes/like.js";
import watchlaterroutes from "./routes/watchlater.js";
import historyroutes from "./routes/history.js";
import commentroutes from "./routes/comment.js";
import downloadroutes from "./routes/download.js";
import paymentroutes from "./routes/payment.js";
import subscriptionroutes from "./routes/subscription.js";
dotenv.config();

// Allow mongoose to buffer commands until connection is established
mongoose.set('bufferCommands', true);

// Handle uncaught exceptions and unhandled rejections to prevent crashes
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  // Don't exit, just log
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit, just log
});
const app = express();
import path from "path";
app.use(cors());
app.use(express.json({ limit: "30mb", extended: true }));
app.use(express.urlencoded({ limit: "30mb", extended: true }));
app.use("/uploads", express.static(path.join("uploads")));
app.get("/", (req, res) => {
  res.send("You tube backend is working");
});
app.use(bodyParser.json());
app.use("/user", userroutes);
app.use("/video", videoroutes);
app.use("/like", likeroutes);
app.use("/watch", watchlaterroutes);
app.use("/history", historyroutes);
app.use("/comment", commentroutes);
app.use("/download", downloadroutes);
app.use("/payment", paymentroutes);
app.use("/subscription", subscriptionroutes);
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`server running on port ${PORT}`);
});

const DBURL = process.env.DB_URL || "mongodb+srv://testuser:testpass@cluster0.mongodb.net/youtube?retryWrites=true&w=majority";

// Connect to MongoDB asynchronously without blocking server startup
const connectDB = async () => {
  try {
    await mongoose.connect(DBURL, {
      serverSelectionTimeoutMS: 30000, // Increased timeout for DNS resolution
      maxPoolSize: 10, // Maintain up to 10 socket connections
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
      family: 4 // Use IPv4, skip trying IPv6
    });
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.log("MongoDB connection error:", error.message);
    console.log("Server will continue running without database connection");
    console.log("Please check your MongoDB Atlas IP whitelist and ensure DB_URL is correct");
    console.log("Please start MongoDB service to enable full functionality");
    // Retry connection after 10 seconds
    setTimeout(connectDB, 10000);
  }
};

connectDB();

// Handle mongoose connection events to prevent crashes
mongoose.connection.on('error', (error) => {
  console.log("MongoDB connection error:", error.message);
});

mongoose.connection.on('disconnected', () => {
  console.log("MongoDB disconnected");
});
