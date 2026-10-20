'use client';

import { useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper';
import { A11y, EffectCoverflow, Keyboard, Navigation } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/effect-coverflow';
import 'swiper/css/navigation';
import { contentfulImageUrl, type GalleryImage } from '@/lib/gallery';

interface Props {
  images: GalleryImage[];
  onOpen: (index: number) => void;
}

// Centred loop mode needs enough slides to fill both sides of a wide screen;
// with fewer, Swiper leaves one side empty. Short sets are repeated to reach this.
const MIN_LOOP_SLIDES = 12;

// Coverflow carousel: the centred image is large, neighbours are smaller and
// tilted. Slides keep each image's own aspect ratio (fixed height, auto width).
export default function CarouselGallery({ images, onOpen }: Props) {
  const [swiper, setSwiper] = useState<SwiperType | null>(null);
  const [active, setActive] = useState(0);
  const count = images.length;
  const loop = count >= 3;
  const copies = loop ? Math.ceil(MIN_LOOP_SLIDES / count) : 1;
  const slides = Array.from({ length: copies }, () => images).flat();

  // Jump to the nearest slide showing image `target`, so a dot click doesn't
  // spin through a whole copy of the set.
  const goTo = (target: number) => {
    if (!swiper) return;
    const current = swiper.realIndex;
    let best = target;
    for (let i = target; i < slides.length; i += count) {
      if (Math.abs(i - current) < Math.abs(best - current)) best = i;
    }
    swiper.slideToLoop(best);
  };

  return (
    <div className="gallery-swiper-wrap">
      <Swiper
        className="gallery-swiper"
        modules={[EffectCoverflow, Navigation, Keyboard, A11y]}
        effect="coverflow"
        centeredSlides
        slidesPerView="auto"
        loop={loop}
        grabCursor
        keyboard={{ enabled: true }}
        navigation
        onSwiper={setSwiper}
        onRealIndexChange={(s) => setActive(s.realIndex % count)}
        coverflowEffect={{ rotate: 28, stretch: 0, depth: 140, modifier: 1, slideShadows: false }}
      >
        {slides.map((img, i) => (
          <SwiperSlide key={img.src + i} className="!w-auto">
            <button
              type="button"
              onClick={() => onOpen(i % count)}
              className="block cursor-zoom-in"
              aria-label={img.alt || `Xem ảnh ${(i % count) + 1}`}
            >
              <img
                src={contentfulImageUrl(img.src, 1200)}
                alt={img.alt}
                width={img.width}
                height={img.height}
                loading="lazy"
                className="h-64 sm:h-96 w-auto max-w-[80vw] object-cover rounded-xl shadow-lg"
              />
            </button>
          </SwiperSlide>
        ))}
      </Swiper>

      {count > 1 && (
        <div className="gallery-dots">
          {images.map((img, i) => (
            <button
              key={img.src + i}
              type="button"
              onClick={() => goTo(i)}
              className={i === active ? 'is-active' : undefined}
              aria-label={`Đến ảnh ${i + 1}`}
              aria-current={i === active}
            />
          ))}
        </div>
      )}
    </div>
  );
}
