'use client';

import { useEffect, useRef } from 'react';

interface Props {
  src: string;
  type?: string;
  caption?: string;
}

// A video in a post body. Never starts by itself: the reader presses play.
export default function PostVideo({ src, type, caption }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Pause once it has completely left the screen; coming back never resumes it.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !document.fullscreenElement && !document.pictureInPictureElement) video.pause();
    });
    observer.observe(video);

    return () => observer.disconnect();
  }, []);

  return (
    <div className="my-8 flex flex-col items-center">
      <video
        ref={videoRef}
        className="rounded-lg w-full"
        playsInline
        controls
        preload="metadata"
      >
        {/* #t: iOS Safari shows no first frame before play without it */}
        <source src={`${src}#t=0.001`} type={type} />
      </video>
      {caption && (
        <p className="text-sm text-sage text-center mt-2 italic">{caption}</p>
      )}
    </div>
  );
}
