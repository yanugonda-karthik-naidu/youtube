 import React, { useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { useUser } from "@/lib/AuthContext";
import axiosInstance from "@/lib/axiosinstance";
import { Play } from "lucide-react";

const DownloadedContent = () => {
  const [downloads, setDownloads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useUser();

  useEffect(() => {
    const fetchDownloads = async () => {
      if (!user?._id) return;
      try {
        const res = await axiosInstance.get(`/download/user/${user._id}`);
        setDownloads(res.data);
      } catch (error) {
        console.log(error);
      } finally {
        setLoading(false);
      }
    };
    fetchDownloads();
  }, [user]);

  if (loading) {
    return <div>Loading downloads...</div>;
  }

  if (downloads.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No downloaded videos yet.</p>
        <p className="text-sm text-gray-400 mt-2">
          Videos you download will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Downloaded Videos</h2>
      <div className="grid gap-4">
        {downloads.map((download) => (
          <div
            key={download._id}
            className="flex gap-4 p-4 bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => window.open(`/watch/${download.videoId._id}`, "_blank")}
          >
            <div className="relative w-40 h-24 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
              <video
                src={`http://localhost:5000${download.videoId.filepath}`}
                className="w-full h-full object-cover"
                muted
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
                <Play className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-sm line-clamp-2 mb-1">
                {download.videoId.videotitle}
              </h3>
              <p className="text-xs text-gray-600 mb-1">
                {download.videoId.videochanel}
              </p>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>{download.videoId.views.toLocaleString()} views</span>
                <span>•</span>
                <span>{formatDistanceToNow(new Date(download.downloadedAt))} ago</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DownloadedContent;
