"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CALM_LINES, drawCards, pickOne, type Deck, type PictureCard } from "./decks";
import type { MessageCard } from "./forestCards";

type Card = MessageCard | PictureCard;
const isPicture = (card: Card): card is PictureCard => "src" in card;

const LINE_MS = 2600;
const FLIP_GAP_MS = 250;

interface Deal {
  id: number;
  cards: Card[];
  calm: string[];
}

const deal = (deck: Deck, count: number, id: number): Deal => ({ id, cards: drawCards<Card>(deck.cards, count), calm: pickOne(CALM_LINES) });

/** One deck: 1 or 3 cards face down, a few calming lines, tap to turn over, tap again for the large card. */
export default function Reading({ deck, onBack }: { deck: Deck; onBack: () => void }) {
  const [count, setCount] = useState(1);
  const [hand, setHand] = useState(() => deal(deck, 1, 0));
  const [open, setOpen] = useState<boolean[]>([]);
  const [said, setSaid] = useState("");
  const [large, setLarge] = useState<Card | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const timers = useRef<number[]>([]);

  const stopFlips = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    return stopFlips;
  }, []);

  const chooseCount = (n: number) => {
    if (n === count) return;
    stopFlips();
    setCount(n);
    setOpen([]);
    setSaid("");
    setHand((h) => deal(deck, n, h.id + 1));
  };

  const flip = (i: number) => {
    setOpen((o) => hand.cards.map((_, k) => k === i || !!o[k]));
    const card = hand.cards[i];
    setSaid(isPicture(card) ? card.alt : `${card.title}. ${card.message} ${card.affirmation}`);
  };

  const flipAll = () => {
    stopFlips();
    timers.current = hand.cards.flatMap((_, i) => (open[i] ? [] : [i])).map((i, k) => window.setTimeout(() => flip(i), k * FLIP_GAP_MS));
  };

  const allOpen = hand.cards.every((_, i) => open[i]);
  const closeLarge = useCallback(() => setLarge(null), []);

  return (
    <section aria-labelledby="dm-deck-name">
      <h2 id="dm-deck-name" ref={heading} tabIndex={-1} className="dm-deck-name">{deck.name}</h2>
      <div className="dm-mode" role="group" aria-label="Số lá muốn rút">
        {[1, 3].map((n) => (
          <button key={n} type="button" aria-pressed={count === n} onClick={() => chooseCount(n)}>Rút {n} lá</button>
        ))}
      </div>

      <CalmLines key={`calm-${hand.id}`} lines={hand.calm} />

      <ul key={hand.id} className="dm-spread" data-count={count}>
        {hand.cards.map((card, i) => (
          <li key={i} style={{ animationDelay: `${i * 0.15}s` }}>
            <button
              type="button"
              className="dm-slot"
              data-open={!!open[i]}
              aria-label={open[i] ? undefined : `Lá bài úp số ${i + 1}, bấm để lật`}
              aria-haspopup={open[i] ? "dialog" : undefined}
              onClick={() => (open[i] ? setLarge(card) : flip(i))}
            >
              <span className="dm-face dm-back">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={deck.back} alt="" width={600} height={930} />
              </span>
              <span className="dm-face dm-front">
                {isPicture(card) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={card.src} alt={card.alt} />
                ) : (
                  <>
                    <Clover />
                    <span className="dm-card-title">{card.title}</span>
                    <span className="dm-card-message">{card.message}</span>
                    <span className="dm-card-affirmation">{card.affirmation}</span>
                    <span className="dm-card-more">Nhấn để xem thêm</span>
                  </>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="dm-tools">
        <button type="button" className="dm-btn is-main" aria-disabled={allOpen} onClick={flipAll}>Mở bài</button>
        <button type="button" className="dm-btn" onClick={onBack}>Chọn bộ khác</button>
      </div>
      <p className="dm-hint">
        {count === 1 ? "Chạm vào lá bài để lật, hoặc bấm “Mở bài”." : "Chạm vào một lá để lật, hoặc bấm “Mở bài” để lật cả ba."}{" "}
        {deck.kind === "picture" ? "Chạm vào lá đã lật để xem hình lá bài lớn." : "Chạm vào lá đã lật để đọc lời nhắn đầy đủ."}
      </p>
      <p className="sr-only" role="status">{said}</p>

      {large && (
        <LargeCard label={isPicture(large) ? large.alt : large.title} onClose={closeLarge}>
          {isPicture(large) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={large.src} alt={large.alt} className="dm-large-picture" />
          ) : (
            <>
              <Clover />
              <h3 className="dm-large-title">{large.title}</h3>
              <p className="dm-large-message">{large.message}</p>
              <div className="dm-large-letter">
                <h4>Lời nhắn dành cho bạn</h4>
                <p>{large.letter}</p>
              </div>
              <p className="dm-large-affirmation">
                <span>Câu khẳng định</span>
                {large.affirmation}
              </p>
            </>
          )}
        </LargeCard>
      )}
    </section>
  );
}

/** The lines appear one after another; with reduced motion they are all there at once (CSS). */
function CalmLines({ lines }: { lines: string[] }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (at >= lines.length - 1) return;
    const t = setTimeout(() => setAt(at + 1), LINE_MS);
    return () => clearTimeout(t);
  }, [at, lines]);
  return (
    <div className="dm-calm">
      {lines.map((line, i) => <p key={line} data-now={i === at}>{line}</p>)}
    </div>
  );
}

/** Native modal dialog: Escape, focus trap and giving focus back to the card come with it. */
function LargeCard({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    // A click on the dialog element itself is a click on the backdrop (the content fills the box).
    <dialog ref={ref} className="dm-large" aria-label={label} onClose={onClose} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div className="dm-large-in">
        {children}
        <button type="button" className="dm-btn is-main" onClick={() => ref.current?.close()}>Cảm ơn lá bài</button>
      </div>
    </dialog>
  );
}

function Clover() {
  return (
    <svg className="dm-clover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <path d="M20 20c-6-1-9-6-6-9s7 0 6 9zM20 20c1-6 6-9 9-6s0 7-9 6zM20 20c6 1 9 6 6 9s-7 0-6-9zM20 20c-1 6-6 9-9 6s0-7 9-6z" />
      <path d="M20 20c2 6 1 11-2 15" />
    </svg>
  );
}
