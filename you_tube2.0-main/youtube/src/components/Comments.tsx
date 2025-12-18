import React, { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";
import { formatDistanceToNow } from "date-fns";
import { useUser } from "@/lib/AuthContext";
import axiosInstance from "@/lib/axiosinstance";
import { ThumbsUp, ThumbsDown } from "lucide-react";
interface Comment {
  _id: string;
  videoid: string;
  userid: string;
  commentbody: string;
  usercommented: string;
  commentedon: string;
  userCity?: string;
  likes: number;
  dislikes: number;
  likedBy: string[];
  dislikedBy: string[];
  translations: Record<string, string>;
  originalLanguage: string;
}
const Comments = ({ videoId }: any) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [translatedComments, setTranslatedComments] = useState<Record<string, string>>({});
  const [selectedLanguages, setSelectedLanguages] = useState<Record<string, string>>({});
  const [likeLoading, setLikeLoading] = useState<Record<string, boolean>>({});
  const [dislikeLoading, setDislikeLoading] = useState<Record<string, boolean>>({});

  const getUserCity = (): Promise<string> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve("Unknown");
        return;
      }
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`
            );
            const data = await response.json();
            const city =
              data.address?.city ||
              data.address?.town ||
              data.address?.village ||
              data.address?.municipality ||
              "Unknown";
            resolve(city);
          } catch (error) {
            resolve("Unknown");
          }
        },
        () => {
          resolve("Unknown");
        }
      );
    });
  };
  useEffect(() => {
    loadComments();
  }, [videoId]);

  const loadComments = async () => {
    try {
      const res = await axiosInstance.get(`/comment/${videoId}`);
      setComments(res.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };
  if (loading) {
    return <div>Loading history...</div>;
  }
  const handleSubmitComment = async () => {
    if (!user || !newComment.trim()) return;

    // Validate comment: only alphabets, numbers, and spaces allowed
    const commentRegex = /^[a-zA-Z0-9\s]+$/;
    if (!commentRegex.test(newComment)) {
      alert("Special characters are not allowed in comments. Please use only alphabets, numbers, and spaces.");
      return;
    }

    setIsSubmitting(true);
    try {
      const city = await getUserCity();
      const res = await axiosInstance.post("/comment/postcomment", {
        videoid: videoId,
        userid: user._id,
        commentbody: newComment,
        usercommented: user.name,
        userCity: city,
        originalLanguage: 'en', // Assume English for now, can detect later
      });
      if (res.data.comment) {
        setComments([res.data.comment, ...comments]);
      }
      setNewComment("");
    } catch (error) {
      console.error("Error adding comment:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (comment: Comment) => {
    setEditingCommentId(comment._id);
    setEditText(comment.commentbody);
  };

  const handleUpdateComment = async () => {
    if (!editText.trim()) return;
    try {
      const res = await axiosInstance.post(
        `/comment/editcomment/${editingCommentId}`,
        { commentbody: editText }
      );
      if (res.data) {
        setComments((prev) =>
          prev.map((c) =>
            c._id === editingCommentId ? { ...c, commentbody: editText } : c
          )
        );
        setEditingCommentId(null);
        setEditText("");
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await axiosInstance.delete(`/comment/deletecomment/${id}`);
      if (res.data.comment) {
        setComments((prev) => prev.filter((c) => c._id !== id));
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleLike = async (id: string) => {
    if (!user) return;
    try {
      const res = await axiosInstance.post(`/comment/likecomment/${id}`, { userid: user._id });
      setComments((prev) =>
        prev.map((c) =>
          c._id === id ? { ...c, likes: res.data.likes, dislikes: res.data.dislikes } : c
        )
      );
    } catch (error) {
      console.log(error);
    }
  };

  const handleDislike = async (id: string) => {
    if (!user || dislikeLoading[id]) return;
    setDislikeLoading((prev) => ({ ...prev, [id]: true }));
    try {
      const res = await axiosInstance.post(`/comment/dislikecomment/${id}`, { userid: user._id });
      if (res.data.message === "Comment deleted due to excessive dislikes") {
        setComments((prev) => prev.filter((c) => c._id !== id));
      } else {
        setComments((prev) =>
          prev.map((c) =>
            c._id === id ? { ...c, likes: res.data.likes, dislikes: res.data.dislikes } : c
          )
        );
      }
    } catch (error) {
      console.log(error);
    } finally {
      setDislikeLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleTranslate = async (id: string, targetLanguage: string) => {
    if (!targetLanguage) return;
    try {
      const res = await axiosInstance.post(`/comment/translatecomment/${id}`, { targetLanguage });
      setTranslatedComments((prev) => ({ ...prev, [`${id}-${targetLanguage}`]: res.data.translatedText }));
      setSelectedLanguages((prev) => ({ ...prev, [id]: targetLanguage }));
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">{comments.length} Comments</h2>

      {user && (
        <div className="flex gap-4">
          <Avatar className="w-10 h-10">
            <AvatarImage src={user.image || ""} />
            <AvatarFallback>{user.name?.[0] || "U"}</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <Textarea
              placeholder="Add a comment..."
              value={newComment}
              onChange={(e: any) => setNewComment(e.target.value)}
              className="min-h-[80px] resize-none border-0 border-b-2 rounded-none focus-visible:ring-0"
            />
            <div className="flex gap-2 justify-end">
              <Button
                variant="ghost"
                onClick={() => setNewComment("")}
                disabled={!newComment.trim()}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmitComment}
                disabled={!newComment.trim() || isSubmitting}
              >
                Comment
              </Button>
            </div>
          </div>
        </div>
      )}
      <div className="space-y-4">
        {comments.length === 0 ? (
          <p className="text-sm text-gray-500 italic">
            No comments yet. Be the first to comment!
          </p>
        ) : (
          comments.map((comment) => (
            <div key={comment._id} className="flex gap-4">
              <Avatar className="w-10 h-10">
                <AvatarFallback>{comment.usercommented[0]}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm">
                    {comment.usercommented}
                  </span>
                  {comment.userCity && (
                    <span className="text-xs text-gray-500">
                      from {comment.userCity}
                    </span>
                  )}
                  <span className="text-xs text-gray-600">
                    {formatDistanceToNow(new Date(comment.commentedon))} ago
                  </span>
                </div>

                {editingCommentId === comment._id ? (
                  <div className="space-y-2">
                    <Textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                    />
                    <div className="flex gap-2 justify-end">
                      <Button
                        onClick={handleUpdateComment}
                        disabled={!editText.trim()}
                      >
                        Save
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setEditingCommentId(null);
                          setEditText("");
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-sm">
                      {selectedLanguages[comment._id] ? translatedComments[`${comment._id}-${selectedLanguages[comment._id]}`] || comment.commentbody : comment.commentbody}
                    </p>
                    <div className="flex gap-2 mt-2 text-sm text-gray-500">
                      <button
                        onClick={() => handleLike(comment._id)}
                        disabled={likeLoading[comment._id]}
                        className={`flex items-center gap-1 ${comment.likedBy.some(id => id === user?._id) ? 'text-blue-500' : ''} ${likeLoading[comment._id] ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <ThumbsUp size={16} /> {likeLoading[comment._id] ? '...' : comment.likes}
                      </button>
                      <button
                        onClick={() => handleDislike(comment._id)}
                        disabled={dislikeLoading[comment._id]}
                        className={`flex items-center gap-1 ${comment.dislikedBy.some(id => id === user?._id) ? 'text-red-500' : ''} ${dislikeLoading[comment._id] ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <ThumbsDown size={16} /> {dislikeLoading[comment._id] ? '...' : comment.dislikes}
                      </button>
                      <select
                        onChange={(e) => handleTranslate(comment._id, e.target.value)}
                        className="text-xs border rounded px-1"
                        aria-label="Translate comment"
                      >
                        <option value="">Translate</option>
                        <option value="en">English</option>
                        <option value="es">Spanish</option>
                        <option value="fr">French</option>
                        <option value="de">German</option>
                        <option value="zh">Chinese</option>
                        <option value="hi">Hindi</option>
                        <option value="ta">Tamil</option>
                        <option value="te">Telugu</option>
                        <option value="bn">Bengali</option>
                        <option value="mr">Marathi</option>
                        <option value="gu">Gujarati</option>
                        <option value="kn">Kannada</option>
                        <option value="ml">Malayalam</option>
                        <option value="pa">Punjabi</option>
                      </select>
                      {comment.userid === user?._id && (
                        <>
                          <button onClick={() => handleEdit(comment)}>
                            Edit
                          </button>
                          <button onClick={() => handleDelete(comment._id)}>
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Comments;
