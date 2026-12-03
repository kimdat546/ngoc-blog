import { EDGE_SEEDS, SHAPES, SWATCH_SEEDS, WASH_SEEDS, edgeBandSvg, swatchSvg, washMaskSvg, washRimSvg } from "@/components/artbook/edges";

// Static painted-edge / watercolour / swatch masks for the artbook, prerendered at build.
export const dynamic = "force-static";

function all(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of EDGE_SEEDS) {
    out[`edge-${s}-top`] = edgeBandSvg(s, false);
    out[`edge-${s}-bottom`] = edgeBandSvg(s + 11, true);
  }
  for (const sh of SHAPES)
    for (let i = 1; i <= WASH_SEEDS; i++) {
      out[`wash-${sh}-${i}`] = washMaskSvg(sh, i);
      out[`rim-${sh}-${i}`] = washRimSvg(sh, i);
    }
  for (let i = 1; i <= SWATCH_SEEDS; i++) out[`swatch-${i}`] = swatchSvg(i);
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
