'use client';

import { useEffect, useRef, useState } from 'react';

interface Props {
  src: string;
  type?: string;
  caption?: string;
}

// A video in a post body. Never starts by itself: the reader presses play. Portrait videos are capped
// to 75 % of the screen height and centred; landscape ones fill the text column.
export default function PostVideo({ src, type, caption }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [portrait, setPortrait] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Contentful has no dimensions for videos, so read them from the file. The metadata
    // may already be there before hydration.
    const measure = () => setPortrait(video.videoHeight > video.videoWidth);
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) measure();
    video.addEventListener('loadedmetadata', measure);

    // Pause once it has completely left the screen; coming back never resumes it.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !document.fullscreenElement && !document.pictureInPictureElement) video.pause();
    });
    observer.observe(video);

    return () => {
      video.removeEventListener('loadedmetadata', measure);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="my-8 flex flex-col items-center">
      <video
        ref={videoRef}
        className={`rounded-lg max-w-full ${portrait ? 'h-auto w-auto max-h-[75vh] supports-[height:1svh]:max-h-[75svh]' : 'w-full'}`}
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
