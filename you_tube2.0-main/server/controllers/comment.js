import comment from "../Modals/comment.js";
import user from "../Modals/Auth.js";
import mongoose from "mongoose";

export const postcomment = async (req, res) => {
  const { videoid, userid, commentbody, usercommented, userCity, originalLanguage } = req.body;

  // Validate commentbody: only alphabets, numbers, and spaces allowed
  const commentRegex = /^[a-zA-Z0-9\s]+$/;
  if (!commentRegex.test(commentbody)) {
    return res.status(400).json({ message: "Comments can only contain alphabets, numbers, and spaces. Special characters are not allowed." });
  }

  // Get user information to populate userCity if not provided
  let city = userCity;
  if (!city && userid) {
    try {
      const userDoc = await user.findById(userid);
      if (userDoc && userDoc.city) {
        city = userDoc.city;
      }
    } catch (error) {
      console.log("Error fetching user city:", error);
    }
  }

  const commentdata = {
    videoid,
    userid,
    commentbody,
    usercommented,
    userCity: city,
    originalLanguage: originalLanguage || 'en',
  };

  const postcomment = new comment(commentdata);
  try {
    const savedComment = await postcomment.save();
    return res.status(200).json({ comment: savedComment });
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
    return res.status(404).send("comment unavailable");
  }

  try {
    const commentDoc = await comment.findById(_id);
    if (!commentDoc) {
      return res.status(404).send("comment not found");
    }

    // Check if user already liked
    if (commentDoc.likedBy.some(id => id.toString() === userid)) {
      return res.status(400).json({ message: "Already liked" });
    }

    // Remove from disliked if exists
    if (commentDoc.dislikedBy.some(id => id.toString() === userid)) {
      commentDoc.dislikedBy.pull(userid);
      commentDoc.dislikes = Math.max(0, commentDoc.dislikes - 1);
    }

    // Add to liked
    commentDoc.likedBy.push(userid);
    commentDoc.likes += 1;

    await commentDoc.save();
    res.status(200).json({ likes: commentDoc.likes, dislikes: commentDoc.dislikes });
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const dislikecomment = async (req, res) => {
  const { id: _id } = req.params;
  const { userid } = req.body;

  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(404).send("comment unavailable");
  }

  try {
    const commentDoc = await comment.findById(_id);
    if (!commentDoc) {
      return res.status(404).send("comment not found");
    }

    // Check if user already disliked
    if (commentDoc.dislikedBy.some(id => id.toString() === userid)) {
      return res.status(400).json({ message: "Already disliked" });
    }

    // Remove from liked if exists
    if (commentDoc.likedBy.some(id => id.toString() === userid)) {
      commentDoc.likedBy.pull(userid);
      commentDoc.likes = Math.max(0, commentDoc.likes - 1);
    }

    // Add to disliked
    commentDoc.dislikedBy.push(userid);
    commentDoc.dislikes += 1;

    // Check if dislikes reach 2, delete the comment
    if (commentDoc.dislikes >= 2) {
      await commentDoc.deleteOne();
      return res.status(200).json({ message: "Comment deleted due to excessive dislikes" });
    }

    await commentDoc.save();
    res.status(200).json({ likes: commentDoc.likes, dislikes: commentDoc.dislikes });
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const translatecomment = async (req, res) => {
  const { id: _id } = req.params;
  const { targetLanguage } = req.body;

  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(404).send("comment unavailable");
  }

  try {
    const commentDoc = await comment.findById(_id);
    if (!commentDoc) {
      return res.status(404).send("comment not found");
    }

    // Check if translation already exists
    if (commentDoc.translations.has(targetLanguage)) {
      return res.status(200).json({ translatedText: commentDoc.translations.get(targetLanguage) });
    }

    // Use Google Translate API for proper translation
    const response = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${commentDoc.originalLanguage}&tl=${targetLanguage}&dt=t&q=${encodeURIComponent(commentDoc.commentbody)}`);
    const data = await response.json();
    const translatedText = data[0][0][0];

    // Save translation
    commentDoc.translations.set(targetLanguage, translatedText);
    await commentDoc.save();

    res.status(200).json({ translatedText });
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
