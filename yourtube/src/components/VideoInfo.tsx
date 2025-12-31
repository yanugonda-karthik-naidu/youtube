import React, { useEffect, useState } from "react";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Button } from "./ui/button";
import {
  Clock,
  Download,
  MoreHorizontal,
  Share,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useUser } from "@/lib/AuthContext";
import axiosInstance from "@/lib/axiosinstance";

import PremiumUpgrade from "./PremiumUpgrade";

const VideoInfo = ({ video }: any) => {
  const [likes, setlikes] = useState(video.Like || 0);
  const [dislikes, setDislikes] = useState(video.Dislike || 0);
  const [isLiked, setIsLiked] = useState(false);
  const [isDisliked, setIsDisliked] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const { user } = useUser();
  const [isWatchLater, setIsWatchLater] = useState(false);
  const [loadingLike, setLoadingLike] = useState(false);
  const [loadingDislike, setLoadingDislike] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(false);
  const [showPremiumPrompt, setShowPremiumPrompt] = useState(false);
  const [isDownloaded, setIsDownloaded] = useState(false);

  // const user: any = {
  //   id: "1",
  //   name: "John Doe",
  //   email: "john@example.com",
  //   image: "https://github.com/shadcn.png?height=32&width=32",
  // };
  useEffect(() => {
    setlikes(video.Like || 0);
    setDislikes(video.Dislike || 0);
    setIsLiked(false);
    setIsDisliked(false);
  }, [video]);

  useEffect(() => {
    const fetchLikeStatus = async () => {
      if (user) {
        try {
          const response = await axiosInstance.get(`/like/status/${video._id}/${user._id}`);
          setIsLiked(response.data.liked);
          setIsDisliked(response.data.disliked);
        } catch (error) {
          console.error("Error fetching like status:", error);
        }
      }
    };
    fetchLikeStatus();
  }, [video._id, user]);

  useEffect(() => {
    const checkDownloadStatus = async () => {
      if (user) {
        try {
          const response = await axiosInstance.get(`/download/user/${user._id}`);
          const isVideoDownloaded = response.data.some((download: any) => download.videoId._id === video._id);
          setIsDownloaded(isVideoDownloaded);
        } catch (error) {
          console.error("Error checking download status:", error);
        }
      }
    };
    checkDownloadStatus();
  }, [video._id, user]);

  useEffect(() => {
    const handleviews = async () => {
      if (user) {
        try {
          return await axiosInstance.post(`/history/${video._id}`, {
            userId: user?._id,
          });
        } catch (error) {
          return console.log(error);
        }
      } else {
        return await axiosInstance.post(`/history/${video?._id}`);
      }
    };
    handleviews();
  }, [user]);
  const handleLike = async () => {
    if (!user || loadingLike) return;
    setLoadingLike(true);
    try {
      const res = await axiosInstance.post(`/like/${video._id}`, {
        userId: user?._id,
      });
      setIsLiked(res.data.liked);
      if (res.data.liked) {
        setlikes((prev: any) => prev + 1);
        if (isDisliked) {
          setDislikes((prev: any) => prev - 1);
          setIsDisliked(false);
        }
      } else {
        setlikes((prev: any) => prev - 1);
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoadingLike(false);
    }
  };
  const handleWatchLater = async () => {
    if (!user) return;
    try {
      const res = await axiosInstance.post(`/watch/${video._id}`, {
        userId: user._id,
      });
      if (res.data.watchlater) {
        setIsWatchLater(!isWatchLater);
      } else {
        setIsWatchLater(false);
      }
    } catch (error) {
      console.log(error);
    }
  };
  const handleDislike = async () => {
    if (!user) return;
    try {
      const res = await axiosInstance.post(`/like/dislike/${video._id}`, {
        userId: user?._id,
      });
      setIsDisliked(res.data.disliked);
      if (res.data.disliked) {
        setDislikes((prev: any) => prev + 1);
        if (isLiked) {
          setlikes((prev: any) => prev - 1);
          setIsLiked(false);
        }
      } else {
        setDislikes((prev: any) => prev - 1);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleDownload = async () => {
    if (!user || downloadLoading) return;
    setDownloadLoading(true);
    try {
      // First, check if download is allowed (this will return JSON)
      const checkResponse = await axiosInstance.post(`/download/check/${video._id}`, {
        userId: user._id,
      });

      if (!checkResponse.data.allowed) {
        if (checkResponse.data.upgradeRequired) {
          setShowPremiumPrompt(true);
        } else {
          alert(checkResponse.data.message || "Download not allowed.");
        }
        setDownloadLoading(false);
        return;
      }

      // If allowed, proceed with actual download
      const response = await axiosInstance.post(`/download/${video._id}`, {
        userId: user._id,
      }, {
        responseType: 'blob' // Handle file download
      });

      // Create a download link and trigger the download to user's downloads folder
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${video.videotitle || video.title || 'video'}.mp4`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      // Update download state
      setIsDownloaded(true);

      alert("Video downloaded successfully!");
    } catch (error: any) {
      console.error("Download error:", error);
      alert("Failed to download video. Please try again.");
    } finally {
      setDownloadLoading(false);
    }
  };
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{video.videotitle}</h1>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="w-10 h-10">
            <AvatarFallback>{video.videochanel[0]}</AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-medium">{video.videochanel}</h3>
            <p className="text-sm text-gray-600">1.2M subscribers</p>
          </div>
          <Button className="ml-4">Subscribe</Button>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-gray-100 rounded-full">
            <Button
              variant="ghost"
              size="sm"
              className="rounded-l-full"
              onClick={handleLike}
              disabled={loadingLike || isDisliked}
            >
              <ThumbsUp
                className={`w-5 h-5 mr-2 ${
                  isLiked ? "fill-black text-black" : ""
                }`}
              />
              {likes.toLocaleString()}
            </Button>
            <div className="w-px h-6 bg-gray-300" />
            <Button
              variant="ghost"
              size="sm"
              className="rounded-r-full"
              onClick={handleDislike}
              disabled={loadingDislike || isLiked}
            >
              <ThumbsDown
                className={`w-5 h-5 mr-2 ${
                  isDisliked ? "fill-black text-black" : ""
                }`}
              />
              {dislikes.toLocaleString()}
            </Button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className={`bg-gray-100 rounded-full ${
              isWatchLater ? "text-primary" : ""
            }`}
            onClick={handleWatchLater}
          >
            <Clock className="w-5 h-5 mr-2" />
            {isWatchLater ? "Saved" : "Watch Later"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="bg-gray-100 rounded-full"
          >
            <Share className="w-5 h-5 mr-2" />
            Share
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={`bg-gray-100 rounded-full ${isDownloaded ? "text-green-600" : ""}`}
            onClick={handleDownload}
            disabled={downloadLoading || isDownloaded}
          >
            <Download className="w-5 h-5 mr-2" />
            {downloadLoading ? "Downloading..." : isDownloaded ? "Downloaded" : "Download"}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="bg-gray-100 rounded-full"
          >
            <MoreHorizontal className="w-5 h-5" />
          </Button>
        </div>
      </div>
      <div className="bg-gray-100 rounded-lg p-4">
        <div className="flex gap-4 text-sm font-medium mb-2">
          <span>{video.views.toLocaleString()} views</span>
          <span>{formatDistanceToNow(new Date(video.createdAt))} ago</span>
        </div>
        <div className={`text-sm ${showFullDescription ? "" : "line-clamp-3"}`}>
          <p>
            Sample video description. This would contain the actual video
            description from the database.
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 p-0 h-auto font-medium"
          onClick={() => setShowFullDescription(!showFullDescription)}
        >
          {showFullDescription ? "Show less" : "Show more"}
        </Button>
      </div>

      {showPremiumPrompt && (
        <PremiumUpgrade
          onClose={() => setShowPremiumPrompt(false)}
          onSuccess={() => {
            setShowPremiumPrompt(false);
            // Optionally refresh user data or show success message
          }}
        />
      )}
    </div>
  );
};

export default VideoInfo;
