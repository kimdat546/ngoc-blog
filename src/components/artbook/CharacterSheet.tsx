import { Note } from "./Pencil";
import { SCENE_COLOURS } from "./palette";
import { swatchBg } from "./edges";

/**
 * Character-sheet study of Ngọc (the girl from the hero painting): pencil
 * construction lines behind her, handwritten notes with arrows, her colours.
 */
const NOTES: { text: string; x: string; y: string; arrow: "left" | "right"; side: "l" | "r" }[] = [
  { text: "má hồng, cười hoài ^^", x: "76%", y: "6%", arrow: "left", side: "r" },
  { text: "tóc dài, bay theo gió", x: "84%", y: "36%", arrow: "left", side: "r" },
  { text: "đang tập vẽ tử đằng", x: "-6%", y: "42%", arrow: "right", side: "l" },
  { text: "ngồi chậm thôi, không vội", x: "-4%", y: "84%", arrow: "right", side: "l" },
];

export default function CharacterSheet({ big = false }: { big?: boolean }) {
  return (
    <figure className="relative mx-auto w-full" style={{ maxWidth: big ? "34rem" : "28rem" }}>
      <div className="relative mx-auto w-[64%] sm:w-[60%]" style={{ aspectRatio: "1105 / 1295" }}>
        {/* construction: head circle, centre line, gesture curve, proportion ticks */}
        <svg className="pencil-lines !inset-0 !h-full !w-full" viewBox="0 0 100 117" preserveAspectRatio="none" aria-hidden="true">
          <ellipse cx="57" cy="18" rx="13" ry="14.5" />
          <path d="M60 2 C 58 14, 56 26, 55 34" />
          <path d="M44 19 C 52 21, 62 21, 70 18" />
          <path d="M55 34 C 46 50, 36 66, 30 84 C 26 96, 24 104, 22 112" />
          <path d="M58 40 C 66 56, 72 76, 74 104" />
          <path d="M-8 3 h 10 M-8 33 h 10 M-8 63 h 10 M-8 93 h 10 M-3 3 V 112" />
          <path d="M4 110 C 30 114, 70 114, 98 108" />
        </svg>
        <picture>
          <source type="image/avif" srcSet="/images/hero/girl-300.avif 300w, /images/hero/girl-440.avif 440w" sizes="(min-width: 640px) 300px, 60vw" />
          <img
            src="/images/hero/girl-440.webp"
            srcSet="/images/hero/girl-300.webp 300w, /images/hero/girl-440.webp 440w"
            sizes="(min-width: 640px) 300px, 60vw"
            alt="Ký hoạ nhân vật Ngọc: cô gái tóc dài, váy hoa đào, ngồi vẽ trong sổ"
            width={440}
            height={516}
            loading="lazy"
            decoding="async"
            className="relative block h-full w-full"
          />
        </picture>
        {NOTES.map((n) => (
          <span
            key={n.text}
            className={`absolute hidden w-max whitespace-nowrap sm:block ${n.side === "l" ? "-translate-x-full text-right" : ""}`}
            style={{ left: n.x, top: n.y }}
          >
            <Note as="span" arrow={n.arrow} className="text-[0.98rem]">
              {n.text}
            </Note>
          </span>
        ))}
      </div>

      {/* notes as a list on phones */}
      <ul className="note mt-4 space-y-0.5 text-center text-[1rem] sm:hidden">
        {NOTES.map((n) => (
          <li key={n.text}>~ {n.text}</li>
        ))}
      </ul>

      <figcaption className="mt-6">
        <Note className="text-center text-[1rem]">bảng màu nhân vật</Note>
        <ul className="mx-auto mt-2 grid max-w-md grid-cols-3 justify-items-center gap-y-3 sm:grid-cols-6">
          {SCENE_COLOURS.map((c, i) => (
            <li key={c.name} className="w-[4.6rem] text-center">
              <span className="swatch mx-auto block h-9 w-14" style={{ backgroundImage: swatchBg(c.paint, 20 + i) }} aria-hidden="true" />
              <span className="note block text-[0.88rem] leading-tight">{c.name}</span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
