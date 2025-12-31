import mongoose from "mongoose";

const videochema = mongoose.Schema(
  {
    videotitle: { type: String, required: true },
    description: { type: String },
    tags: { type: [String] },
    filepath: { type: String, required: true },
    filename: String,
    filetype: String,
    filesize: Number,
    videochanel: String,
    uploader: String,
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
    Like: { type: Number, default: 0 },
    Dislike: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("videofiles", videochema);
