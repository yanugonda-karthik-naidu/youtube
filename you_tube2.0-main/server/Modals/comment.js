import mongoose from "mongoose";
const commentschema = mongoose.Schema(
  {
    userid: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    videoid: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "videofiles",
      required: true,
    },
    commentbody: { type: String },
    usercommented: { type: String },
    commentedon: { type: Date, default: Date.now },
    // Multilingual support
    translations: {
      type: Map,
      of: String,
      default: new Map(),
    },
    originalLanguage: { type: String, default: 'en' },
    // User location
    userCity: { type: String },
    // Likes and dislikes
    likes: { type: Number, default: 0 },
    dislikes: { type: Number, default: 0 },
    likedBy: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "user"
    }],
    dislikedBy: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "user"
    }],
  },
  {
    timestamps: true,
  }
);



export default mongoose.model("comment", commentschema);
