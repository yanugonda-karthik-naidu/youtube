import ChannelHeader from "@/components/ChannelHeader";
import Channeltabs from "@/components/Channeltabs";
import ChannelVideos from "@/components/ChannelVideos";
import VideoUploader from "@/components/VideoUploader";
import DownloadedContent from "@/components/DownloadedContent";
import { useUser } from "@/lib/AuthContext";
import axiosInstance from "@/lib/axiosinstance";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";

const ChannelPage = () => {
  const router = useRouter();
  const { id } = router.query;
  const { user: loggedInUser } = useUser();
  const [channel, setChannel] = useState<any>(null);
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("videos");

  useEffect(() => {
    const fetchChannelData = async () => {
      if (!id) return;
      try {
        // Assuming an endpoint to get channel details by id
        const channelRes = await axiosInstance.get(`/user/get`);
        const channel = channelRes.data?.find((chan: any) => chan._id.toString() === id);
        if (channel) {
          setChannel(channel);
          // Assuming an endpoint to get videos by channel id
          const videosRes = await axiosInstance.get(`/video/getall`);
          const videos = videosRes.data?.filter(
            (vid: any) => vid.uploader === id
          );
          setVideos(videos);
        } else {
          setError("Channel not found.");
        }
      } catch (error) {
        console.error("Error fetching channel data:", error);
        setError("Failed to fetch channel data. Please try again later.");
      } finally {
        setLoading(false);
      }
    };
    fetchChannelData();
  }, [id]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div className="text-center py-12 text-red-500">{error}</div>;
  }

  if (!channel) {
    return <div>Channel not found</div>;
  }

  return (
    <div className="flex-1 min-h-screen bg-white">
      <div className="max-w-full mx-auto">
        <ChannelHeader channel={channel} user={loggedInUser} />
        <Channeltabs activeTab={activeTab} onTabChange={setActiveTab} />
        {loggedInUser?._id === id && (
          <div className="px-4 pb-8">
            <VideoUploader
              channelId={id as string}
              channelName={channel?.channelname}
            />
          </div>
        )}
        <div className="px-4 pb-8">
          {activeTab === "downloads" ? (
            <DownloadedContent />
          ) : (
            <ChannelVideos videos={videos} />
          )}
        </div>
      </div>
    </div>
  );
};

export default ChannelPage;
