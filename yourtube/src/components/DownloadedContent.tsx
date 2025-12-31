import React, { useEffect, useState } from "react";
import { useUser } from "@/lib/AuthContext";
import axiosInstance from "@/lib/axiosinstance";
import { formatDistanceToNow } from "date-fns";
import { getAllOfflineVideos, deleteOfflineVideo } from "@/lib/offlineStorage";
import { Trash2 } from "lucide-react";

const DownloadedContent = () => {
  const { user } = useUser();
  const [downloads, setDownloads] = useState<any[]>([]);
  const [offlineVideos, setOfflineVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const handleDeleteDownload = async (download: any) => {
    if (!user) return;

    try {
      if (download.isOffline) {
        // Delete from IndexedDB
        await deleteOfflineVideo(download._id);
        setOfflineVideos(prev => prev.filter(v => v.videoId !== download._id));
      } else {
        // Delete from server
        await axiosInstance.delete(`/download/${download._id}`);
        setDownloads(prev => prev.filter(d => d._id !== download._id));
      }
    } catch (error) {
      console.error("Error deleting download:", error);
    }
  };

  useEffect(() => {
    const fetchDownloads = async () => {
      if (!user) return;

      try {
        // Fetch online downloads
        const res = await axiosInstance.get(`/download/user/${user._id}`);
        setDownloads(res.data);

        // Fetch offline videos from IndexedDB
        const offline = await getAllOfflineVideos();
        setOfflineVideos(offline);
      } catch (error) {
        console.error("Error fetching downloads:", error);
        // If online fails, try to show offline videos
        try {
          const offline = await getAllOfflineVideos();
          setOfflineVideos(offline);
        } catch (offlineError) {
          console.error("Error fetching offline videos:", offlineError);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchDownloads();
  }, [user]);

  if (loading) {
    return <div>Loading downloads...</div>;
  }

  // Combine online and offline downloads, avoiding duplicates
  const onlineVideoIds = new Set(downloads.map(d => d.videoId._id));
  const allDownloads = [
    ...downloads.map(d => ({ ...d, isOffline: false })),
    ...offlineVideos
      .filter(v => !onlineVideoIds.has(v.videoId)) // Only include offline videos not already in online downloads
      .map(v => ({
        _id: v.videoId,
        videoId: v.data,
        downloadedAt: v.downloadedAt,
        isOffline: true,
        blob: v.blob
      }))
  ];

  if (allDownloads.length === 0) {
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
      <div className="grid gap-4">
        {allDownloads.map((download) => {
          const videoSrc = download.isOffline
            ? URL.createObjectURL(download.blob)
            : `http://localhost:5000/uploads/${download.videoId.filepath}`;

          return (
            <div
              key={download._id}
              className="flex gap-4 p-4 bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow cursor-pointer group"
              onClick={() => download.isOffline ? null : window.location.href = `/watch/${download.videoId._id}`}
            >
              <div className="flex-shrink-0 relative">
                <video
                  src={videoSrc}
                  className="w-40 h-24 object-cover rounded"
                  muted
                />
                {download.isOffline && (
                  <div className="absolute top-1 right-1 bg-green-500 text-white text-xs px-1 rounded">
                    Offline
                  </div>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteDownload(download);
                  }}
                  className="absolute top-1 left-1 bg-red-500 text-white p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                  title="Delete download"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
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
                  <span>
                    {(() => {
                      try {
                        const date = new Date(download.downloadedAt);
                        if (isNaN(date.getTime())) {
                          return "Recently";
                        }
                        return formatDistanceToNow(date) + " ago";
                      } catch (error) {
                        return "Recently";
                      }
                    })()}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DownloadedContent;
