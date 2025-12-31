"use client";

import React, { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";
import { formatDistanceToNow } from "date-fns";
import { ThumbsUp, ThumbsDown } from "lucide-react";
import { useUser } from "@/lib/AuthContext";
import axiosInstance from "@/lib/axiosinstance";
interface Comment {
  _id: string;
  videoid: string;
  userid: string;
  commentbody: string;
  usercommented: string;
  commentedon: string;
  likes: string[];
  dislikes: string[];
  city: string;
  originalLanguage?: string;
  translations?: Record<string, string>;
}
const Comments = ({ videoId }: any) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isGeolocationAvailable, setIsGeolocationAvailable] = useState(false);
  const [isGeolocationEnabled, setIsGeolocationEnabled] = useState(false);
  const [commentTranslations, setCommentTranslations] = useState<Record<string, Record<string, string>>>({});
  const [displayLanguage, setDisplayLanguage] = useState<Record<string, string>>({});

  // Handle geolocation on client side only
  useEffect(() => {
    if (typeof window !== 'undefined' && navigator.geolocation) {
      setIsGeolocationAvailable(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCoords({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setIsGeolocationEnabled(true);
        },
        (error) => {
          console.log('Geolocation error:', error);
          setIsGeolocationEnabled(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
        }
      );
    } else {
      setIsGeolocationAvailable(false);
    }
  }, []);

  const fetchedComments = [
    {
      _id: "1",
      videoid: videoId,
      userid: "1",
      commentbody: "Great video! Really enjoyed watching this.",
      usercommented: "John Doe",
      commentedon: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      _id: "2",
      videoid: videoId,
      userid: "2",
      commentbody: "Thanks for sharing this amazing content!",
      usercommented: "Jane Smith",
      commentedon: new Date(Date.now() - 7200000).toISOString(),
    },
  ];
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
    if (!user || !user._id || !newComment.trim()) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const payload: any = {
        videoid: videoId,
        userid: user._id,
        commentbody: newComment,
        usercommented: user.name,
      };

      // Send GPS coordinates if available for accurate location
      if (coords && coords.latitude && coords.longitude) {
        payload.lat = coords.latitude;
        payload.lng = coords.longitude;
      }

      const res = await axiosInstance.post("/comment/postcomment", payload);
      if (res.data) {
        setComments([res.data, ...comments]);
        setNewComment("");
      }
    } catch (error: any) {
      console.log("Error response:", error.response);
      console.log("Error data:", error.response?.data);
      if (error.response && error.response.status === 400) {
        setError(error.response.data.message || "Invalid comment. Please check for special characters.");
      } else {
        setError("Failed to add comment. Please try again.");
      }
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
      if (res.data) {
        setComments((prev) =>
          prev.map((c) =>
            c._id === id ? res.data : c
          )
        );
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleDislike = async (id: string) => {
    if (!user) return;
    try {
      const res = await axiosInstance.post(`/comment/dislikecomment/${id}`, { userid: user._id });
      if (res.data) {
        setComments((prev) =>
          prev.map((c) =>
            c._id === id ? res.data : c
          )
        );
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleTranslate = async (commentId: string, targetLang: string) => {
    if (!targetLang) return;

    try {
      // Check if translation is already cached
      if (commentTranslations[commentId]?.[targetLang]) {
        setDisplayLanguage(prev => ({ ...prev, [commentId]: targetLang }));
        return;
      }

      const res = await axiosInstance.post("/comment/translatecomment", { commentId, targetLang });
      if (res.data.translatedText) {
        // Cache the translation
        setCommentTranslations(prev => ({
          ...prev,
          [commentId]: {
            ...prev[commentId],
            [targetLang]: res.data.translatedText
          }
        }));
        setDisplayLanguage(prev => ({ ...prev, [commentId]: targetLang }));
      }
    } catch (error) {
      console.log(error);
    }
  };

  const getDisplayText = (comment: Comment) => {
    const selectedLang = displayLanguage[comment._id];
    if (selectedLang && commentTranslations[comment._id]?.[selectedLang]) {
      return commentTranslations[comment._id][selectedLang];
    }
    return comment.commentbody;
  };

  const getLanguageLabel = (comment: Comment) => {
    const selectedLang = displayLanguage[comment._id];
    if (selectedLang) {
      const langNames: Record<string, string> = {
        en: 'English', hi: 'Hindi', bn: 'Bengali', te: 'Telugu', mr: 'Marathi',
        ta: 'Tamil', ur: 'Urdu', gu: 'Gujarati', kn: 'Kannada', or: 'Odia',
        pa: 'Punjabi', as: 'Assamese', ml: 'Malayalam', es: 'Spanish',
        fr: 'French', de: 'German', it: 'Italian', pt: 'Portuguese',
        ru: 'Russian', ja: 'Japanese', ko: 'Korean', zh: 'Chinese'
      };
      return ` (${langNames[selectedLang] || selectedLang})`;
    }
    return '';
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
            {error && (
              <p className="text-red-500 text-sm">{error}</p>
            )}
            {!isGeolocationAvailable && (
              <p className="text-yellow-600 text-sm">
                Location services not available. City will be detected from IP address.
              </p>
            )}
            {isGeolocationAvailable && !isGeolocationEnabled && (
              <p className="text-yellow-600 text-sm">
                Please enable location services for accurate city detection.
              </p>
            )}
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
                <AvatarImage src="" />
                <AvatarFallback>{comment.usercommented?.[0] || "U"}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm">
                    {comment.usercommented}
                  </span>
                  <span className="text-xs text-gray-600">
                    {formatDistanceToNow(new Date(comment.commentedon))} ago
                  </span>
                  {comment.city && (
                    <span className="text-xs text-gray-500">
                      {comment.city}
                    </span>
                  )}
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
                      {getDisplayText(comment)}
                      {getLanguageLabel(comment)}
                    </p>
                    <div className="flex gap-2 mt-2 text-sm text-gray-500">
                      <button onClick={() => handleLike(comment._id)} className="flex items-center gap-1">
                        <ThumbsUp className="w-4 h-4" />
                        {comment.likes?.length || 0}
                      </button>
                      <button onClick={() => handleDislike(comment._id)} className="flex items-center gap-1">
                        <ThumbsDown className="w-4 h-4" />
                        {comment.dislikes?.length || 0}
                      </button>
                      <select onChange={(e) => handleTranslate(comment._id, e.target.value)} className="text-xs" aria-label="Translate comment">
                        <option value="">Translate</option>
                        <option value="en">English</option>
                        <option value="hi">Hindi</option>
                        <option value="bn">Bengali</option>
                        <option value="te">Telugu</option>
                        <option value="mr">Marathi</option>
                        <option value="ta">Tamil</option>
                        <option value="ur">Urdu</option>
                        <option value="gu">Gujarati</option>
                        <option value="kn">Kannada</option>
                        <option value="or">Odia</option>
                        <option value="pa">Punjabi</option>
                        <option value="as">Assamese</option>
                        <option value="ml">Malayalam</option>
                        <option value="es">Spanish</option>
                        <option value="fr">French</option>
                        <option value="de">German</option>
                        <option value="it">Italian</option>
                        <option value="pt">Portuguese</option>
                        <option value="ru">Russian</option>
                        <option value="ja">Japanese</option>
                        <option value="ko">Korean</option>
                        <option value="zh">Chinese</option>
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
