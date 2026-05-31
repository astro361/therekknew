"use client";

import { useState, useEffect, useRef } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import type { Video } from "@/lib/supabase/types";

interface VideoCardProps {
  video: Video;
}

function VideoCard({ video }: VideoCardProps) {
  const router = useRouter();

  const formatDate = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
    if (days < 365) return `${Math.floor(days / 30)} months ago`;
    return `${Math.floor(days / 365)} years ago`;
  };

  return (
    <div
      onClick={() => router.push(`/video/${video.id}`)}
      className="flex flex-col gap-2 cursor-pointer group"
    >
      <div className="relative aspect-video bg-neutral-800 rounded-lg overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center">
          <svg
            className="w-12 h-12 text-neutral-600 group-hover:text-primary transition-colors"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
        {video.duration && (
          <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded">
            {Math.floor(video.duration / 60)}:{String(video.duration % 60).padStart(2, "0")}
          </div>
        )}
      </div>
      <div className="flex gap-3">
        <div className="w-9 h-9 rounded-full bg-neutral-700 flex-shrink-0" />
        <div className="flex flex-col">
          <h3 className="text-sm font-medium line-clamp-2 leading-snug group-hover:text-primary transition-colors">
            {video.title}
          </h3>
          <p className="text-xs text-neutral-400 mt-1">Therekk</p>
          <p className="text-xs text-neutral-400">
            {formatDate(video.created_at)}
          </p>
        </div>
      </div>
    </div>
  );
}

function VideoCardSkeleton() {
  return (
    <div className="flex flex-col gap-2 animate-pulse">
      <div className="aspect-video bg-neutral-800 rounded-lg" />
      <div className="flex gap-3">
        <div className="w-9 h-9 rounded-full bg-neutral-800 flex-shrink-0" />
        <div className="flex flex-col gap-2 flex-1">
          <div className="h-4 bg-neutral-800 rounded w-3/4" />
          <div className="h-3 bg-neutral-800 rounded w-1/2" />
        </div>
      </div>
    </div>
  );
}

interface SidebarLinkProps {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
}

function SidebarLink({ icon, label, active, onClick }: SidebarLinkProps) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
        active
          ? "bg-primary text-white"
          : "text-neutral-300 hover:bg-neutral-800 hover:text-white"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

interface SidebarSectionProps {
  title?: string;
  children: React.ReactNode;
}

function SidebarSection({ title, children }: SidebarSectionProps) {
  return (
    <div className="flex flex-col gap-1">
      {title && (
        <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider px-3 py-2">
          {title}
        </h3>
      )}
      {children}
    </div>
  );
}

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [supabase, setSupabase] = useState<ReturnType<typeof createBrowserClient> | null>(null);

  const router = useRouter();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseAnonKey) {
      setSupabase(createBrowserClient(supabaseUrl, supabaseAnonKey));
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;

    const fetchVideos = async () => {
      try {
        const { data, error } = await supabase
          .from("videos")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) throw error;
        setVideos(data || []);
      } catch (err) {
        console.error("Failed to fetch videos:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchVideos();
  }, [supabase]);

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    router.refresh();
  };

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-60" : "w-16"
        } bg-neutral-900 border-r border-neutral-800 flex flex-col transition-all duration-300 flex-shrink-0 overflow-hidden`}
      >
        {/* Toggle Button */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="flex items-center gap-3 px-4 py-4 hover:bg-neutral-800 transition-colors"
        >
          <svg className="w-6 h-6 text-primary flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          {sidebarOpen && (
            <span className="font-bold text-lg tracking-tight text-primary">Therekk</span>
          )}
        </button>

        <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-4">
          <SidebarSection>
            <SidebarLink
              active
              icon={<svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>}
              label="Home"
            />
            <SidebarLink
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>}
              label="Search"
            />
            <SidebarLink
              icon={<svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>}
              label="Explore"
            />
            <SidebarLink
              onClick={() => router.push("/photos")}
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>}
              label="Photos"
            />
            <SidebarLink
              onClick={() => router.push("/upload")}
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/></svg>}
              label="Upload"
            />
            <SidebarLink
              onClick={() => router.push("/chat")}
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg>}
              label="AI Chat"
            />
          </SidebarSection>

          {sidebarOpen && (
            <div className="border-t border-neutral-800 my-2" />
          )}

          <SidebarSection title={sidebarOpen ? "Library" : undefined}>
            <SidebarLink
              icon={<svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8 12.5v-9l6 4.5-6 4.5z"/></svg>}
              label="Library"
            />
            <SidebarLink
              icon={<svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M13 3h-2v10l3.5-2 5.5 4H22l-6-8-3.5 2L10 3z"/></svg>}
              label="History"
            />
            <SidebarLink
              icon={<svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>}
              label="Watch Later"
            />
          </SidebarSection>

          {sidebarOpen && (
            <div className="border-t border-neutral-800 my-2" />
          )}

          <SidebarSection title={sidebarOpen ? "Account" : undefined}>
            <SidebarLink
              onClick={handleSignOut}
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>}
              label="Sign Out"
            />
          </SidebarSection>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-neutral-800 px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-neutral-800 rounded-lg transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="flex-1 max-w-2xl">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search"
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-full px-5 py-2 pl-12 text-sm focus:outline-none focus:border-primary transition-colors"
                />
                <svg
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.push("/upload")}
                className="p-2 hover:bg-neutral-800 rounded-full transition-colors"
                title="Upload"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </button>
              <button className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-sm font-bold">
                T
              </button>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-6">
          {/* Filter chips */}
          <div className="flex gap-3 mb-6 overflow-x-auto pb-2">
            {["All", "Trending", "New", "For You", "Recently Added"].map((filter) => (
              <button
                key={filter}
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  filter === "All"
                    ? "bg-primary text-white"
                    : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          {/* Reddit-style sidebar (right side) */}
          <div className="flex gap-6">
            {/* Main video grid */}
            <div className="flex-1">
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
                  {[...Array(8)].map((_, i) => (
                    <VideoCardSkeleton key={i} />
                  ))}
                </div>
              ) : videos.length === 0 ? (
                <div className="text-center py-16">
                  <div className="w-16 h-16 mx-auto bg-neutral-800 rounded-full flex items-center justify-center mb-4">
                    <svg className="w-8 h-8 text-neutral-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h2 className="text-xl font-semibold mb-2">No videos yet</h2>
                  <p className="text-neutral-400 mb-4">Be the first to upload a video!</p>
                  <button
                    onClick={() => router.push("/upload")}
                    className="px-6 py-2 bg-primary hover:bg-primary-hover text-white font-medium rounded-lg transition-colors"
                  >
                    Upload Video
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
                  {videos.map((video) => (
                    <VideoCard key={video.id} video={video} />
                  ))}
                </div>
              )}
            </div>

            {/* Reddit-style sidebar */}
            <aside className="hidden xl:block w-80 flex-shrink-0 space-y-4">
              {/* Community info card */}
              <div className="bg-neutral-900 rounded-xl p-4 border border-neutral-800">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center font-bold text-lg">
                    T
                  </div>
                  <div>
                    <h2 className="font-semibold">r/Therekk</h2>
                    <p className="text-xs text-neutral-400">Community • 12.4K members</p>
                  </div>
                </div>
                <p className="text-sm text-neutral-300 mb-4">
                  Welcome to the Therekk community! Share your projects, get feedback, and connect with fellow enthusiasts.
                </p>
                <div className="flex gap-2">
                  <button className="flex-1 bg-primary hover:bg-primary-hover text-white font-medium py-2 rounded-full text-sm transition-colors">
                    Join
                  </button>
                  <button className="px-4 border border-neutral-700 hover:bg-neutral-800 text-neutral-300 font-medium py-2 rounded-full text-sm transition-colors">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Quick links */}
              <div className="bg-neutral-900 rounded-xl p-4 border border-neutral-800">
                <h3 className="font-semibold text-sm mb-3">Quick Links</h3>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Photos", href: "/photos" },
                    { label: "Upload", href: "/upload" },
                    { label: "About", href: "#" },
                    { label: "Discord", href: "#" },
                  ].map((link) => (
                    <button
                      key={link.label}
                      onClick={() => link.href !== "#" && router.push(link.href)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-sm transition-colors"
                    >
                      <span>{link.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
