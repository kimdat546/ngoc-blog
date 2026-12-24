import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.ctfassets.net',
      },
    ],
  },
  async headers() {
    // Default for /public is "max-age=0, must-revalidate": every hero layer waited on the
    // network again on each visit. File names carry no hash, so not immutable: fresh for a
    // day, then shown from cache while the browser checks for a newer file.
    const rules = [
      {
        source: '/images/:dir(hero|forest)/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=2592000' }],
      },
    ];
    // Test copies (Vercel previews, ngoc-blog.hypercoding.dev) stay out of search engines.
    if (process.env.VERCEL_ENV === "preview") {
      rules.push({ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] });
    }
    return rules;
  },
};

export default nextConfig;
