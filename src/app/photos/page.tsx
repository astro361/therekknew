"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { createBrowserClient } from "@supabase/ssr";
import type { Photo } from "@/lib/supabase/types";
import { useRouter } from "next/navigation";

interface PhotoWithUser extends Photo {
  profiles?: {
    email: string;
  };
}

export default function PhotosPage() {
  const [photos, setPhotos] = useState<PhotoWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [votedPosts, setVotedPosts] = useState<Set<string>>(new Set());
  const [supabase, setSupabase] = useState<ReturnType<typeof createBrowserClient> | null>(null);

  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

  const router = useRouter();
  const PAGE_SIZE = 10;

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseAnonKey) {
      setSupabase(createBrowserClient(supabaseUrl, supabaseAnonKey));
    }
  }, []);

  const fetchPhotos = useCallback(async (pageNum: number, append = false) => {
    if (!supabase) return;

    if (pageNum === 0) setLoading(true);
    else setLoadingMore(true);

    try {
      const from = pageNum * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      const { data, error } = await supabase
        .from("photos")
        .select("*, profiles(email)")
        .order("created_at", { ascending: false })
        .range(from, to);

      if (error) throw error;

      if (append) {
        setPhotos((prev) => [...prev, ...(data || [])]);
      } else {
        setPhotos(data || []);
      }

      setHasMore((data?.length || 0) === PAGE_SIZE);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load photos");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [supabase]);

  useEffect(() => {
    if (supabase) {
      fetchPhotos(0);
    }
  }, [supabase, fetchPhotos]);

  // Infinite scroll
  useEffect(() => {
    if (loading) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          const nextPage = page + 1;
          setPage(nextPage);
          fetchPhotos(nextPage, true);
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => observerRef.current?.disconnect();
  }, [loading, loadingMore, hasMore, page, fetchPhotos]);

  const handleVote = async (photoId: string, direction: "up" | "down") => {
    if (!supabase) return;

    const isVoted = votedPosts.has(`${photoId}-${direction}`);
    const multiplier = direction === "up" ? 1 : -1;

    // Optimistic update
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === photoId
          ? { ...p, votes: p.votes + (isVoted ? -multiplier : multiplier) }
          : p
      )
    );

    setVotedPosts((prev) => {
      const newSet = new Set(prev);
      const key = `${photoId}-${direction}`;
      const oppositeKey = `${photoId}-${direction === "up" ? "down" : "up"}`;

      if (newSet.has(key)) {
        newSet.delete(key);
      } else {
        newSet.add(key);
        newSet.delete(oppositeKey);
      }
      return newSet;
    });

    // Update in Supabase
    const photo = photos.find((p) => p.id === photoId);
    if (photo) {
      const newVotes = photo.votes + (isVoted ? -multiplier : multiplier);
      await supabase
        .from("photos")
        .update({ votes: newVotes })
        .eq("id", photoId);
    }
  };

  const getImageUrl = (storagePath: string) => {
    if (!supabase) return "";
    const { data: { publicUrl } } = supabase.storage.from("photos").getPublicUrl(storagePath);
    return publicUrl;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-neutral-800 px-6 py-4">
          <h1 className="text-xl font-semibold">Photos</h1>
        </header>
        <div className="max-w-3xl mx-auto p-6 space-y-4">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="bg-neutral-900 rounded-xl border border-neutral-800 p-4 animate-pulse"
            >
              <div className="flex gap-4">
                <div className="flex flex-col items-center gap-1">
                  <div className="w-8 h-8 bg-neutral-800 rounded" />
                  <div className="w-6 h-4 bg-neutral-800 rounded" />
                  <div className="w-8 h-8 bg-neutral-800 rounded" />
                </div>
                <div className="flex-1 space-y-3">
                  <div className="h-48 bg-neutral-800 rounded-lg" />
                  <div className="h-4 bg-neutral-800 rounded w-3/4" />
                  <div className="h-4 bg-neutral-800 rounded w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-neutral-800 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-semibold">Photos</h1>
          <button
            onClick={() => router.push("/upload")}
            className="px-4 py-2 bg-primary hover:bg-primary-hover text-white font-medium rounded-lg transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Upload
          </button>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-3xl mx-auto p-6">
        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
            {error}
          </div>
        )}

        {photos.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 mx-auto bg-neutral-800 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-neutral-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold mb-2">No photos yet</h2>
            <p className="text-neutral-400 mb-4">Be the first to share a photo!</p>
            <button
              onClick={() => router.push("/upload")}
              className="px-6 py-2 bg-primary hover:bg-primary-hover text-white font-medium rounded-lg transition-colors"
            >
              Upload Photo
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {photos.map((photo) => (
              <article
                key={photo.id}
                className="bg-neutral-900 rounded-xl border border-neutral-800 overflow-hidden"
              >
                {/* Vote Section */}
                <div className="p-4 pb-0">
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center gap-1">
                      <button
                        onClick={() => handleVote(photo.id, "up")}
                        className={`p-1 rounded hover:bg-neutral-800 transition-colors ${
                          votedPosts.has(`${photo.id}-up`) ? "text-primary" : "text-neutral-400"
                        }`}
                      >
                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 4l-8 8h5v8h6v-8h5z" />
                        </svg>
                      </button>
                      <span
                        className={`text-sm font-semibold ${
                          votedPosts.has(`${photo.id}-up`)
                            ? "text-primary"
                            : votedPosts.has(`${photo.id}-down`)
                            ? "text-blue-500"
                            : "text-neutral-300"
                        }`}
                      >
                        {photo.votes}
                      </span>
                      <button
                        onClick={() => handleVote(photo.id, "down")}
                        className={`p-1 rounded hover:bg-neutral-800 transition-colors ${
                          votedPosts.has(`${photo.id}-down`) ? "text-blue-500" : "text-neutral-400"
                        }`}
                      >
                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 20l8-8h-5V4H9v8H4z" />
                        </svg>
                      </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1">
                      {photo.caption && (
                        <p className="text-neutral-300 mb-3">{photo.caption}</p>
                      )}
                      <div className="relative rounded-lg overflow-hidden bg-neutral-800">
                        <img
                          src={getImageUrl(photo.storage_path)}
                          alt={photo.caption || "Photo"}
                          className="w-full max-h-[500px] object-contain"
                        />
                      </div>
                      <div className="mt-3 flex items-center gap-4 text-sm text-neutral-400">
                        <span>
                          Posted by{" "}
                          <span className="text-neutral-300">
                            {photo.profiles?.email?.split("@")[0] || "anonymous"}
                          </span>
                        </span>
                        <span>
                          {new Date(photo.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="px-4 py-3 flex gap-4 border-t border-neutral-800 mt-4">
                  <button className="flex items-center gap-2 text-neutral-400 hover:text-primary transition-colors text-sm">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    Comments
                  </button>
                  <button className="flex items-center gap-2 text-neutral-400 hover:text-primary transition-colors text-sm">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                    </svg>
                    Share
                  </button>
                  <button className="flex items-center gap-2 text-neutral-400 hover:text-primary transition-colors text-sm">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                    </svg>
                    Save
                  </button>
                </div>
              </article>
            ))}

            {/* Load More Trigger */}
            <div ref={loadMoreRef} className="py-8 text-center">
              {loadingMore && (
                <div className="flex items-center justify-center gap-3">
                  <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  <span className="text-neutral-400">Loading more...</span>
                </div>
              )}
              {!hasMore && photos.length > 0 && (
                <p className="text-neutral-500">You&apos;ve seen it all!</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
