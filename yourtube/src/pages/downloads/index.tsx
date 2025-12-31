import React from "react";
import DownloadedContent from "@/components/DownloadedContent";

const DownloadsPage = () => {
  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Downloads</h1>
        <DownloadedContent />
      </div>
    </div>
  );
};

export default DownloadsPage;
