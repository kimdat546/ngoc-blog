import type { ReactNode } from "react";
import { documentToReactComponents, type Options } from "@contentful/rich-text-react-renderer";
import { BLOCKS, type Block, type Document, type Inline, type Text } from "@contentful/rich-text-types";

// Inline colour syntax for Contentful rich text (which has no colour mark):
//   (chữ cần tô)[hồng]            text colour
//   (chữ cần tô)[nền vàng]        highlight
//   (chữ cần tô)[đỏ, nền vàng]    both
//   (chữ cần tô)[#8a3ffc]         any hex colour
// Anything whose [...] isn't a known colour is left untouched, so normal
// text like "(xem thêm)[1]" is safe.
//
// The coloured text may hold quotes, brackets, line breaks and bold/italic/links,
// and may run over several paragraphs: Contentful splits a line into one text node
// per formatting change, so matching happens on the whole run, not on single nodes.

// Literal palette values, not theme utilities: the Christmas theme remaps forest/moss/sage
// (moss becomes red there), and a named colour must stay that colour in every theme.
const TEXT_COLORS: Record<string, string> = {
  rừng: "text-[#2d5a3d]",
  rêu: "text-[#4a7c59]",
  "xanh nhạt": "text-[#87a96b]",
  nâu: "text-[#8b6f47]",
  vàng: "text-[#b08415]",
  hồng: "text-rose-500",
  đỏ: "text-red-700",
  "xanh dương": "text-sky-700",
  tím: "text-purple-600",
  cam: "text-orange-600",
};

const HIGHLIGHTS: Record<string, string> = {
  vàng: "bg-yellow-200/70",
  hồng: "bg-rose-100",
  rêu: "bg-[#4a7c59]/15",
  "xanh nhạt": "bg-[#87a96b]/20",
  "xanh dương": "bg-sky-100",
  tím: "bg-purple-100",
  cam: "bg-orange-100",
  nâu: "bg-amber-100",
};

// Unaccented and English spellings map onto the Vietnamese names above.
const ALIASES: Record<string, string> = {
  rung: "rừng", forest: "rừng",
  reu: "rêu", moss: "rêu", "xanh rêu": "rêu", "xanh reu": "rêu", "xanh lá": "rêu", "xanh la": "rêu", green: "rêu",
  "xanh nhat": "xanh nhạt", sage: "xanh nhạt",
  nau: "nâu", brown: "nâu",
  vang: "vàng", gold: "vàng", golden: "vàng", yellow: "vàng",
  hong: "hồng", pink: "hồng", rose: "hồng",
  do: "đỏ", red: "đỏ",
  "xanh duong": "xanh dương", xanh: "xanh dương", blue: "xanh dương",
  tim: "tím", purple: "tím",
  orange: "cam",
};

const HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const HIGHLIGHT_PREFIX_RE = /^(?:nền|nen|bg|highlight)\s+/;
const ZERO_WIDTH_RE = /[\u200b-\u200d\u2060\ufeff]/g;
// The end of a coloured passage: ")[đỏ]", tolerating stray (zero-width) spaces before "[".
const SPEC_RE = /\)[\s\u200b-\u200d\u2060\ufeff]*\[([^[\]\n]+)\]/g;
const EMOTICON_RE = /[:;=]-?[()]+/g;

interface ColorStyle {
  className: string;
  color?: string;
}

function normalize(token: string) {
  const t = token.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
  return ALIASES[t] ?? t;
}

// Parses "đỏ, nền vàng" → classes/style, or null if any part is unknown.
function parseSpec(spec: string): ColorStyle | null {
  const classes: string[] = [];
  let color: string | undefined;

  for (const raw of spec.replace(ZERO_WIDTH_RE, "").split(",")) {
    const token = raw.normalize("NFC").trim().toLowerCase();
    if (!token) return null;

    if (HEX_RE.test(token)) {
      color = token;
      continue;
    }
    if (HIGHLIGHT_PREFIX_RE.test(token)) {
      const bg = HIGHLIGHTS[normalize(token.replace(HIGHLIGHT_PREFIX_RE, ""))];
      if (!bg) return null;
      classes.push(bg, "px-1 rounded-sm box-decoration-clone");
      continue;
    }
    const text = TEXT_COLORS[normalize(token)];
    if (!text) return null;
    classes.push(text);
  }

  return { className: classes.join(" "), color };
}

interface ColorMatch {
  open: number; // index of "("
  close: number; // index of its ")"
  end: number; // just after "]"
  style: ColorStyle;
}

// Index of the "(" that balances the ")" at `close`, not looking before `from`.
function findOpen(text: string, close: number, from: number): number {
  let depth = 1;
  for (let i = close - 1; i >= from; i--) {
    if (text[i] === ")") depth++;
    else if (text[i] === "(" && --depth === 0) return i;
  }
  return -1;
}

// Paragraphs are joined with "\n\n"; a passage is looked for inside its own paragraph first.
const PARAGRAPH_BREAK = "\n\n";

function findColorMatches(text: string): ColorMatch[] {
  const matches: ColorMatch[] = [];
  let noEmoticons: string | undefined;
  for (const m of text.matchAll(SPEC_RE)) {
    const style = parseSpec(m[1]);
    if (!style) continue;
    const close = m.index;
    const lineStart = text.lastIndexOf(PARAGRAPH_BREAK, close) + 1;
    // second try without ":)" and friends, whose bracket has no partner
    noEmoticons ??= text.replace(EMOTICON_RE, (e) => "_".repeat(e.length));
    let open = -1;
    for (const from of [lineStart, 0]) {
      open = findOpen(text, close, from);
      if (open < 0) open = findOpen(noEmoticons, close, from);
      if (open >= 0) break;
    }
    if (open >= 0 && open < close - 1) matches.push({ open, close, end: m.index + m[0].length, style });
  }
  return matches.sort((a, b) => a.open - b.open || b.end - a.end);
}

type RichNode = Block | Inline | Text;

// Synthetic inline node wrapped around coloured content; rendered by `renderRichText`.
const COLORED = "coloredText";
const ATOM = "\ufffc"; // stands for a link / inline entry in the joined text

const isText = (n: RichNode): n is Text => n.nodeType === "text";
const nodeText = (n: RichNode) => (isText(n) ? n.value : ATOM);

// The part of an inline node list between two offsets of its joined text.
function sliceNodes(nodes: RichNode[], from: number, to: number): RichNode[] {
  const out: RichNode[] = [];
  let pos = 0;
  for (const n of nodes) {
    const len = nodeText(n).length;
    const a = Math.max(from - pos, 0);
    const b = Math.min(to - pos, len);
    if (a < b) out.push(isText(n) ? { ...n, value: n.value.slice(a, b) } : n);
    pos += len;
  }
  return out;
}

// Rebuilds nodes[from, to) with every match turned into a COLORED node (nested ones too)
// and its "(" and ")[...]" dropped. Offsets are relative to `nodes`.
function colorNodes(nodes: RichNode[], from: number, to: number, matches: ColorMatch[]): RichNode[] {
  const out: RichNode[] = [];
  let pos = from;
  for (const m of matches) {
    if (m.end <= pos || m.open >= to || (m.open < pos && pos > from)) continue;
    if (m.open > pos) out.push(...sliceNodes(nodes, pos, m.open));
    const a = Math.max(m.open + 1, from);
    const b = Math.min(m.close, to);
    if (a < b) {
      const inner = matches.filter((x) => x.open > m.open && x.end <= m.close);
      out.push({ nodeType: COLORED, data: { style: m.style }, content: colorNodes(nodes, a, b, inner) } as unknown as Inline);
    }
    pos = Math.min(m.end, to);
  }
  if (pos < to) out.push(...sliceNodes(nodes, pos, to));
  return out;
}

// Colours a run of sibling paragraphs (or a single inline container) as one text.
function colorRun(run: (Block | Inline)[]): (Block | Inline)[] {
  const texts = run.map((p) => (p.content as RichNode[]).map(nodeText).join(""));
  const matches = findColorMatches(texts.join(PARAGRAPH_BREAK));
  if (matches.length === 0) return run;
  let base = 0;
  return run.flatMap((p, i) => {
    const local = matches.map((m) => ({ ...m, open: m.open - base, close: m.close - base, end: m.end - base }));
    base += texts[i].length + PARAGRAPH_BREAK.length;
    const content = colorNodes(p.content as RichNode[], 0, texts[i].length, local);
    // a paragraph that only held the closing ")[đỏ]" disappears
    return content.length || !texts[i] ? [{ ...p, content } as Block | Inline] : [];
  });
}

function applyColorSyntax<T extends Document | Block | Inline>(node: T): T {
  const children = node.content as RichNode[];
  if (children.some(isText)) {
    // links keep their own text, so colour inside them separately
    const content = children.map((c) => (isText(c) ? c : applyColorSyntax(c)));
    return colorRun([{ ...node, content } as Block | Inline])[0] as T;
  }
  const out: RichNode[] = [];
  let run: Block[] = [];
  const flush = () => {
    out.push(...colorRun(run));
    run = [];
  };
  for (const c of children as (Block | Inline)[]) {
    if (c.nodeType === BLOCKS.PARAGRAPH) {
      run.push({ ...c, content: (c.content as RichNode[]).map((n) => (isText(n) ? n : applyColorSyntax(n))) } as Block);
    } else {
      flush();
      out.push(applyColorSyntax(c));
    }
  }
  flush();
  return { ...node, content: out } as T;
}

// `documentToReactComponents` plus the colour syntax. Use it for all Contentful rich text.
export function renderRichText(document: Document, options: Options): ReactNode {
  if (!document?.content) return null;
  return documentToReactComponents(applyColorSyntax(document), {
    ...options,
    renderNode: {
      ...options.renderNode,
      [COLORED]: (node, children) => {
        const { className, color } = node.data.style as ColorStyle;
        return (
          <span className={className} style={color ? { color } : undefined}>
            {children}
          </span>
        );
      },
    },
  });
}

// For plain-text uses (search, card excerpts, meta description): keep the words,
// drop the colour syntax.
export function stripColorSyntax(text: string): string {
  if (!text?.includes("[")) return text;
  const cuts = findColorMatches(text).flatMap((m) => [
    [m.open, m.open + 1],
    [m.close, m.end],
  ]);
  let out = "";
  let pos = 0;
  for (const [a, b] of cuts.sort((x, y) => x[0] - y[0])) {
    out += text.slice(pos, a);
    pos = b;
  }
  return out + text.slice(pos);
}
