import video from "../Modals/video.js";
import like from "../Modals/like.js";
import mongoose from "mongoose";

export const handlelike = async (req, res) => {
  const { userId } = req.body;
  const { videoId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    return res.status(404).send("video unavailable");
  }

  try {
    const videoDoc = await video.findById(videoId);
    if (!videoDoc) {
      return res.status(404).send("video not found");
    }

    // Check if user already liked
    if (videoDoc.likedBy.some(id => id.toString() === userId)) {
      return res.status(400).json({ message: "Already liked" });
    }

    // Remove from disliked if exists
    if (videoDoc.dislikedBy.some(id => id.toString() === userId)) {
      videoDoc.dislikedBy.pull(userId);
      videoDoc.Dislike = Math.max(0, videoDoc.Dislike - 1);
    }

    // Add to liked
    videoDoc.likedBy.push(userId);
    videoDoc.Like += 1;

    await videoDoc.save();
    res.status(200).json({ likes: videoDoc.Like, dislikes: videoDoc.Dislike });
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const deletelike = async (req, res) => {
  const { id: _id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(404).send("like unavailable");
  }
  try {
    const likedvideo = await like.findById(_id);
    await like.findByIdAndDelete(_id);
    await video.findByIdAndUpdate(likedvideo.videoid, { $inc: { Like: -1 } });
    return res.status(200).json({ liked: false });
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const handleDislike = async (req, res) => {
  const { userId } = req.body;
  const { videoId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    return res.status(404).send("video unavailable");
  }

  try {
    const videoDoc = await video.findById(videoId);
    if (!videoDoc) {
      return res.status(404).send("video not found");
    }

    // Check if user already disliked
    if (videoDoc.dislikedBy.some(id => id.toString() === userId)) {
      return res.status(400).json({ message: "Already disliked" });
    }

    // Remove from liked if exists
    if (videoDoc.likedBy.some(id => id.toString() === userId)) {
      videoDoc.likedBy.pull(userId);
      videoDoc.Like = Math.max(0, videoDoc.Like - 1);
    }

    // Add to disliked
    videoDoc.dislikedBy.push(userId);
    videoDoc.Dislike += 1;

    await videoDoc.save();
    res.status(200).json({ disliked: true, likes: videoDoc.Like, dislikes: videoDoc.Dislike });
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const getallLikedVideo = async (req, res) => {
  const { userId } = req.params;
  try {
    const likevideo = await like
      .find({ viewer: userId })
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
