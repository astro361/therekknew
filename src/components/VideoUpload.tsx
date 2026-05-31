"use client";

import { useState, useRef } from "react";

export default function VideoUpload() {
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = (e: React.FormEvent) => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) return;

    setUploading(true);
    setProgress(0);
    setMessage("");

    const formData = new FormData();
    formData.append("video", file);
    formData.append("title", file.name);

    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        setProgress(Math.round((event.loaded / event.total) * 100));
      }
    });

    xhr.addEventListener("load", () => {
      setUploading(false);
      if (xhr.status === 200) {
        setMessage("Upload complete!");
      } else {
        setMessage("Upload failed.");
      }
    });

    xhr.addEventListener("error", () => {
      setUploading(false);
      setMessage("Upload failed.");
    });

    xhr.open("POST", "/api/upload");
    xhr.send(formData);
  };

  return (
    <div
      className="flex flex-col items-center justify-center p-8 rounded-lg"
      style={{ backgroundColor: "#102030", minHeight: 300 }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        className="mb-4 text-white file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:text-white file:cursor-pointer"
        style={{ colorScheme: "dark" }}
      />

      <button
        onClick={handleUpload}
        disabled={uploading}
        className="px-6 py-2 rounded font-semibold text-white transition-opacity disabled:opacity-50"
        style={{ backgroundColor: "#CE4420" }}
      >
        {uploading ? "Uploading..." : "Upload"}
      </button>

      {uploading && (
        <div className="w-full max-w-xs mt-6">
          <div className="h-2 rounded overflow-hidden" style={{ backgroundColor: "#1a2540" }}>
            <div
              className="h-full rounded transition-all duration-200"
              style={{
                backgroundColor: "#CE4420",
                width: `${progress}%`,
              }}
            />
          </div>
          <p className="text-white text-center text-sm mt-2">{progress}%</p>
        </div>
      )}

      {message && (
        <p className="text-white mt-4 text-sm">{message}</p>
      )}
    </div>
  );
}
