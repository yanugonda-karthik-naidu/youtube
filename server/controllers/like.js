import mongoose from "mongoose";
import video from "../Modals/video.js";
import like from "../Modals/like.js";

export const handlelike = async (req, res) => {
  const { userId } = req.body;
  const { videoId } = req.params;
  if (!videoId || !mongoose.Types.ObjectId.isValid(videoId)) {
    return res.status(400).json({ message: "Invalid video ID" });
  }
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: "Invalid user ID" });
  }
  try {
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const videoObjectId = new mongoose.Types.ObjectId(videoId);
    const existingLike = await like.findOne({
      viewer: userObjectId,
      videoid: videoObjectId,
      type: 'like',
    });
    const existingDislike = await like.findOne({
      viewer: userObjectId,
      videoid: videoObjectId,
      type: 'dislike',
    });
    if (existingLike) {
      // Unlike: remove like entry and decrement Like
      await like.findByIdAndDelete(existingLike._id);
      await video.findByIdAndUpdate(videoId, { $inc: { Like: -1 } });
      return res.status(200).json({ liked: false });
    } else {
      // Like: create like entry, increment Like, and if disliked, remove dislike and decrement Dislike
      await like.create({ viewer: userObjectId, videoid: videoObjectId, type: 'like' });
      await video.findByIdAndUpdate(videoId, { $inc: { Like: 1 } });
      if (existingDislike) {
        await like.findByIdAndDelete(existingDislike._id);
        await video.findByIdAndUpdate(videoId, { $inc: { Dislike: -1 } });
      }
      return res.status(200).json({ liked: true });
    }
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const handledislike = async (req, res) => {
  const { userId } = req.body;
  const { videoId } = req.params;
  if (!videoId || !mongoose.Types.ObjectId.isValid(videoId)) {
    return res.status(400).json({ message: "Invalid video ID" });
  }
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: "Invalid user ID" });
  }
  try {
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const videoObjectId = new mongoose.Types.ObjectId(videoId);
    const existingLike = await like.findOne({
      viewer: userObjectId,
      videoid: videoObjectId,
      type: 'like',
    });
    const existingDislike = await like.findOne({
      viewer: userObjectId,
      videoid: videoObjectId,
      type: 'dislike',
    });
    if (existingDislike) {
      // Undislike: remove dislike entry and decrement Dislike
      await like.findByIdAndDelete(existingDislike._id);
      await video.findByIdAndUpdate(videoId, { $inc: { Dislike: -1 } });
      return res.status(200).json({ disliked: false });
    } else {
      // Dislike: create dislike entry, increment Dislike, and if liked, remove like and decrement Like
      await like.create({ viewer: userObjectId, videoid: videoObjectId, type: 'dislike' });
      await video.findByIdAndUpdate(videoId, { $inc: { Dislike: 1 } });
      if (existingLike) {
        await like.findByIdAndDelete(existingLike._id);
        await video.findByIdAndUpdate(videoId, { $inc: { Like: -1 } });
      }
      return res.status(200).json({ disliked: true });
    }
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const getLikeStatus = async (req, res) => {
  const { videoId, userId } = req.params;
  if (!videoId || !mongoose.Types.ObjectId.isValid(videoId)) {
    return res.status(400).json({ message: "Invalid video ID" });
  }
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: "Invalid user ID" });
  }
  try {
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const videoObjectId = new mongoose.Types.ObjectId(videoId);
    const existingLike = await like.findOne({
      viewer: userObjectId,
      videoid: videoObjectId,
      type: 'like',
    });
    const existingDislike = await like.findOne({
      viewer: userObjectId,
      videoid: videoObjectId,
      type: 'dislike',
    });
    return res.status(200).json({
      liked: !!existingLike,
      disliked: !!existingDislike,
    });
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const getallLikedVideo = async (req, res) => {
  const { userId } = req.params;
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: "Invalid user ID" });
  }
  try {
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const likevideo = await like
      .find({ viewer: userObjectId })
      .populate({
        path: "videoid",
        model: "videofiles",
      })
      .exec();
    return res.status(200).json(likevideo);
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
