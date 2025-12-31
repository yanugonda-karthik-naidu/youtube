import ChannelHeader from "@/components/ChannelHeader";
import Channeltabs from "@/components/Channeltabs";
import ChannelVideos from "@/components/ChannelVideos";
import VideoUploader from "@/components/VideoUploader";
import DownloadedContent from "@/components/DownloadedContent";
import { useUser } from "@/lib/AuthContext";
import { notFound } from "next/navigation";
import { useRouter } from "next/router";
import React, { useState } from "react";

const index = () => {
  const router = useRouter();
  const { id } = router.query;
  const { user } = useUser();
  const [activeTab, setActiveTab] = useState("videos");

  // Mock channel data - in real app this would come from API
  const channel = user || {
    _id: id,
    name: "Channel Owner",
    channelname: "My Channel",
    email: "channel@example.com",
    image: "https://github.com/shadcn.png?height=32&width=32",
    description: "Welcome to my channel!",
    joinedon: new Date().toISOString(),
  };

  const videos = [
    {
      _id: "1",
      videotitle: "Amazing Nature Documentary",
      filename: "nature-doc.mp4",
      filetype: "video/mp4",
      filepath: "/videos/nature-doc.mp4",
      filesize: "500MB",
      videochanel: "Nature Channel",
      Like: 1250,
      views: 45000,
      uploader: "nature_lover",
      createdAt: new Date().toISOString(),
    },
    {
      _id: "2",
      videotitle: "Cooking Tutorial: Perfect Pasta",
      filename: "pasta-tutorial.mp4",
      filetype: "video/mp4",
      filepath: "/videos/pasta-tutorial.mp4",
      filesize: "300MB",
      videochanel: "Chef's Kitchen",
      Like: 890,
      views: 23000,
      uploader: "chef_master",
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ];

  return (
    <div className="flex-1 min-h-screen bg-white">
      <div className="max-w-full mx-auto">
        <ChannelHeader channel={channel} user={user} />
        <Channeltabs activeTab={activeTab} setActiveTab={setActiveTab} />
        <div className="px-4 pb-8">
          {activeTab === "downloads" ? (
            <DownloadedContent />
          ) : (
            <>
              <VideoUploader channelId={id} channelName={channel?.channelname} />
              <ChannelVideos videos={videos} />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default index;
