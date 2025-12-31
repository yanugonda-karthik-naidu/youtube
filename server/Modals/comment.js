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
    commentbody: {
      type: String,
      required: true,
      validate: {
        validator: function(v) {
          // Don't allow special characters except basic punctuation
          const specialCharsRegex = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/;
          return !specialCharsRegex.test(v);
        },
        message: 'Comments cannot contain special characters'
      }
    },
    usercommented: { type: String },
    commentedon: { type: Date, default: Date.now },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "user", default: [] }],
    dislikes: [{ type: mongoose.Schema.Types.ObjectId, ref: "user", default: [] }],
    city: { type: String, required: true },
    originalLanguage: { type: String, default: 'en' },
    translations: {
      type: Object,
      default: {}
    },
    isModerated: { type: Boolean, default: false },
    moderatedAt: { type: Date },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "user" },
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
commentschema.index({ videoid: 1, commentedon: -1 });
commentschema.index({ dislikes: 1 });

// Pre-save middleware to check for auto-moderation
commentschema.pre('save', function(next) {
  // Auto-remove comments with 2 or more dislikes
  if (this.dislikes && this.dislikes.length >= 2 && !this.isModerated) {
    // Instead of deleting, mark as moderated
    this.isModerated = true;
    this.moderatedAt = new Date();
    // Don't save the comment, effectively removing it
    return next(new Error('Comment removed due to multiple dislikes'));
  }
  next();
});

export default mongoose.model("comment", commentschema);
