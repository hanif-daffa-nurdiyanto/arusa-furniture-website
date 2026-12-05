"use client";

import { ContentImage, type ResponsiveContentImage } from "@/shared/ui/content-image";
import { useEffect, useRef, useState } from "react";

const HeroVideo = ({ src, poster }: { src: string; poster?: ResponsiveContentImage }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const applyPreference = () => {
      if (preference.matches) {
        video.pause();
        return;
      }
      void video.play().catch(() => { /* The play control remains available if autoplay is blocked. */ });
    };
    applyPreference();
    preference.addEventListener("change", applyPreference);
    return () => {
      preference.removeEventListener("change", applyPreference);
      video.pause();
    };
  }, [src]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (!video.paused) {
      video.pause();
      return;
    }
    void video.play().catch(() => { /* Keep the paused state when playback cannot start. */ });
  };

  return (
    <>
      <video key={src} ref={videoRef} aria-hidden="true" muted loop playsInline preload="auto" onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} className="absolute inset-0 size-full object-cover brightness-75 md:brightness-70">
        <source src={src} type="video/mp4" />
      </video>
      {!isPlaying && poster && <ContentImage image={poster} sizes="100vw" className="brightness-75 md:brightness-70" />}
      <button type="button" onClick={togglePlayback} aria-label={isPlaying ? "Pause background video" : "Play background video"} className="absolute right-4 bottom-4 z-10 rounded-arusa-button border border-arusa-white/50 bg-arusa-stormy/40 px-3 py-2 font-arusa-body text-arusa-label text-arusa-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-arusa-white">
        {isPlaying ? "Pause" : "Play"}
      </button>
    </>
  );
};

export { HeroVideo };
