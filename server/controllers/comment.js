import comment from "../Modals/comment.js";
import commentLike from "../Modals/commentLike.js";
import mongoose from "mongoose";
import { translate } from "@vitalets/google-translate-api";

// Language detection helper
const detectLanguage = async (text) => {
  try {
    // Use Google Translate to detect language
    const result = await translate(text, { to: 'en' });
    return result.from.language.iso || 'en';
  } catch (error) {
    console.log('Language detection failed:', error);
    return 'en'; // Default to English
  }
};
export const postcomment = async (req, res) => {
  const { commentbody, videoid, userid, usercommented, lat, lng } = req.body;
  // Validate no special characters
  const specialChars = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/;
  if (specialChars.test(commentbody)) {
    return res.status(400).json({ message: "Comments cannot contain special characters" });
  }
  // Get city from GPS coordinates if available, otherwise from IP
  let city = "Unknown";

  if (lat && lng) {
    // Use GPS coordinates for accurate location
    try {
      const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`);
      const geoData = await geoRes.json();
      city = geoData.address?.city || geoData.address?.town || geoData.address?.village || geoData.address?.suburb || geoData.display_name?.split(',')[0] || "Unknown";
      console.log("Detected city from GPS:", city, "for coords:", lat, lng);
    } catch (error) {
      console.log("Error getting location from GPS:", error);
      city = "Unknown";
    }
  } else {
    // Fallback to IP-based location
    const ip = req.ip || req.connection.remoteAddress || req.socket.remoteAddress || (req.connection.socket ? req.connection.socket.remoteAddress : null);

    if (ip === '127.0.0.1' || ip === '::1' || ip === 'localhost' || !ip) {
      city = "Local"; // For development
    } else {
      try {
        const geoRes = await fetch(`http://ip-api.com/json/${ip}`);
        const geoData = await geoRes.json();
        city = geoData.city || "Unknown";
        console.log("Detected city from IP:", city, "for IP:", ip);
      } catch (error) {
        console.log("Error getting city from IP:", error);
        city = "Unknown";
      }
    }
  }
  // Detect original language
  const originalLanguage = await detectLanguage(commentbody);

  const commentdata = {
    commentbody,
    videoid,
    userid,
    usercommented,
    city,
    originalLanguage,
    likes: [],
    dislikes: [],
    translations: {},
  };
  const postcomment = new comment(commentdata);
  try {
    const savedComment = await postcomment.save();
    return res.status(200).json(savedComment);
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
export const getallcomment = async (req, res) => {
  const { videoid } = req.params;
  try {
    const commentvideo = await comment.find({ videoid: videoid });
    return res.status(200).json(commentvideo);
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
export const deletecomment = async (req, res) => {
  const { id: _id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(404).send("comment unavailable");
  }
  try {
    await comment.findByIdAndDelete(_id);
    return res.status(200).json({ comment: true });
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const editcomment = async (req, res) => {
  const { id: _id } = req.params;
  const { commentbody } = req.body;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(404).send("comment unavailable");
  }
  try {
    const updatecomment = await comment.findByIdAndUpdate(_id, {
      $set: { commentbody: commentbody },
    });
    res.status(200).json(updatecomment);
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const likecomment = async (req, res) => {
  const { id: _id } = req.params;
  const { userid } = req.body;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(404).send("Comment unavailable");
  }
  if (!userid || !mongoose.Types.ObjectId.isValid(userid)) {
    return res.status(400).json({ message: "Invalid user ID" });
  }
  try {
    const userObjectId = new mongoose.Types.ObjectId(userid);
    const updateLike = await comment.updateOne(
      { _id },
      [
        {
          $set: {
            likes: { $cond: { if: { $isArray: "$likes" }, then: "$likes", else: [] } },
            dislikes: { $cond: { if: { $isArray: "$dislikes" }, then: "$dislikes", else: [] } }
          }
        },
        {
          $set: {
            likes: {
              $cond: {
                if: { $in: [userObjectId, "$likes"] },
                then: { $setDifference: ["$likes", [userObjectId]] },
                else: { $setUnion: ["$likes", [userObjectId]] }
              }
            },
            dislikes: {
              $cond: {
                if: { $in: [userObjectId, "$likes"] },
                then: "$dislikes",
                else: { $setDifference: ["$dislikes", [userObjectId]] }
              }
            }
          }
        }
      ]
    );
    if (updateLike.matchedCount === 0) {
      return res.status(404).json({ message: "Comment not found" });
    }
    const updatedComment = await comment.findById(_id);
    res.status(200).json(updatedComment);
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const dislikecomment = async (req, res) => {
  const { id: _id } = req.params;
  const { userid } = req.body;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(404).send("Comment unavailable");
  }
  if (!userid || !mongoose.Types.ObjectId.isValid(userid)) {
    return res.status(400).json({ message: "Invalid user ID" });
  }
  try {
    const userObjectId = new mongoose.Types.ObjectId(userid);
    const updateDislike = await comment.updateOne(
      { _id },
      [
        {
          $set: {
            likes: { $cond: { if: { $isArray: "$likes" }, then: "$likes", else: [] } },
            dislikes: { $cond: { if: { $isArray: "$dislikes" }, then: "$dislikes", else: [] } }
          }
        },
        {
          $set: {
            dislikes: {
              $cond: {
                if: { $in: [userObjectId, "$dislikes"] },
                then: { $setDifference: ["$dislikes", [userObjectId]] },
                else: { $setUnion: ["$dislikes", [userObjectId]] }
              }
            },
            likes: {
              $cond: {
                if: { $in: [userObjectId, "$dislikes"] },
                then: "$likes",
                else: { $setDifference: ["$likes", [userObjectId]] }
              }
            }
          }
        }
      ]
    );
    if (updateDislike.matchedCount === 0) {
      return res.status(404).json({ message: "Comment not found" });
    }
    const updatedComment = await comment.findById(_id);
    // Check if dislikes reach 2 or more from different users, then delete the comment
    if (updatedComment && updatedComment.dislikes.length >= 2) {
      await comment.findByIdAndDelete(_id);
      return res.status(200).json({ message: "Comment deleted due to excessive dislikes" });
    }
    res.status(200).json(updatedComment);
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const translatecomment = async (req, res) => {
  const { commentId, targetLang } = req.body;
  try {
    const commentDoc = await comment.findById(commentId);
    if (!commentDoc) {
      return res.status(404).json({ message: "Comment not found" });
    }

    // Initialize translations if not exists
    if (!commentDoc.translations) {
      commentDoc.translations = {};
    }

    // Check if translation is already cached
    if (commentDoc.translations[targetLang]) {
      return res.status(200).json({
        translatedText: commentDoc.translations[targetLang],
        cached: true
      });
    }

    const text = commentDoc.commentbody;
    const result = await translate(text, { to: targetLang });
    const translatedText = result.text;

    // Cache the translation
    commentDoc.translations[targetLang] = translatedText;
    await commentDoc.save();

    res.status(200).json({ translatedText, cached: false });
  } catch (error) {
    console.error("Translation error:", error);
    return res.status(500).json({ message: "Translation failed" });
  }
};

export const getcommenttranslations = async (req, res) => {
  const { commentId } = req.params;
  try {
    const commentDoc = await comment.findById(commentId);
    if (!commentDoc) {
      return res.status(404).json({ message: "Comment not found" });
    }

    res.status(200).json({
      originalLanguage: commentDoc.originalLanguage,
      translations: commentDoc.translations || {}
    });
  } catch (error) {
    console.error("Get translations error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
