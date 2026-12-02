'use client';

import HeroScene from './hero/HeroScene';

export default function Hero() {
  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="hero"
      className="relative min-h-svh overflow-hidden bg-[#2f5f8f]"
    >
      <HeroScene />

      {/* Main Content */}
      <div className="relative z-20 max-w-2xl px-6 pt-24 sm:pt-28 md:pt-[16vh] md:px-0 md:ml-[7vw] text-center md:text-left mx-auto md:mx-0">
        <div className="mb-5 sm:mb-6 hidden sm:flex justify-center md:justify-start">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-moss rounded-full flex items-center justify-center animate-float">
            <div className="icon-sparkles !text-2xl sm:!text-3xl text-white"></div>
          </div>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white mb-4 sm:mb-6 leading-tight [text-shadow:0_0_24px_rgba(0,0,0,0.55),0_0_12px_rgba(0,0,0,0.45)]">
          Welcome to My
          <span className="block text-cream">Forest Blog</span>
        </h1>

        <p className="text-base sm:text-lg md:text-xl text-white mb-6 sm:mb-8 max-w-md mx-auto md:mx-0 leading-relaxed [text-shadow:0_0_18px_rgba(0,0,0,0.6),0_0_8px_rgba(0,0,0,0.5)] md:px-0 px-2">
          Join me on a journey through nature-inspired stories, personal
          adventures, and articles about the magical connections between life
          and the natural world.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center md:justify-start px-4 md:px-0">
          <button
            onClick={() => scrollToSection("blog")}
            className="btn-forest text-base sm:text-lg px-6 sm:px-8 py-3 sm:py-4"
          >
            <div className="flex items-center justify-center space-x-2">
              <span>Read My Stories</span>
              <div className="icon-arrow-right text-base sm:text-lg"></div>
            </div>
          </button>
          <button
            onClick={() => scrollToSection("about")}
            className="px-6 sm:px-8 py-3 sm:py-4 text-base sm:text-lg bg-moss border-2 border-moss text-white hover:border-white rounded-full transition-all duration-300"
          >
            About Me
          </button>
        </div>
      </div>

      {/* Decorative Elements */}
      <div className="absolute z-20 bottom-6 left-1/2 transform -translate-x-1/2 animate-bounce motion-reduce:animate-none">
        <div className="icon-chevron-down text-2xl text-sage"></div>
      </div>
    </section>
  );
}
