import { DAB_SEEDS, EDGE_SEEDS, PLATE_SEEDS, dabSvg, edgeBandSvg, plateMaskSvg } from "@/themes/forest/components/edges";

// Static painted-edge masks for the forest theme's scenes, prerendered at build.
export const dynamic = "force-static";

function all(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of EDGE_SEEDS) {
    out[`edge-${s}-top`] = edgeBandSvg(s, false);
    out[`edge-${s}-bottom`] = edgeBandSvg(s + 11, true);
  }
  for (const s of PLATE_SEEDS) out[`plate-${s}`] = plateMaskSvg(s);
  for (const s of DAB_SEEDS) out[`dab-${s}`] = dabSvg(s);
  return out;
}

export function generateStaticParams() {
  return Object.keys(all()).map((k) => ({ file: `${k}.svg` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const svg = all()[file.replace(/\.svg$/, "")];
  if (!svg) return new Response("Not found", { status: 404 });
  return new Response(svg, {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
