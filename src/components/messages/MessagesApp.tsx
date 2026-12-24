"use client";

import { useEffect, useRef, useState } from "react";
import { DECKS, INTROS, pickOne, type Deck } from "./decks";
import Reading from "./Reading";
import "./messages.css";

/** "Thông điệp hôm nay": choose a deck, then draw from it (Reading). */
export default function MessagesApp() {
  // The page is static, so the random intro is picked in the browser (hidden until then, see .dm-intro).
  const [intro, setIntro] = useState<string | null>(null);
  const [deck, setDeck] = useState<Deck | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const lastDeck = useRef<string | null>(null);

  useEffect(() => setIntro(pickOne(INTROS)), []);

  // Back in the list: focus the deck the reader came from.
  useEffect(() => {
    if (deck) lastDeck.current = deck.id;
    else if (lastDeck.current) document.getElementById(`deck-${lastDeck.current}`)?.focus({ preventScroll: true });
    if (lastDeck.current && root.current && root.current.getBoundingClientRect().top < 0) window.scrollTo({ top: 0 });
  }, [deck]);

  return (
    <div className="dm" ref={root}>
      <h1 className="dm-title">Thông điệp hôm nay</h1>
      <p className="dm-intro" data-ready={intro !== null}>{intro ?? INTROS[0]}</p>
      {deck ? (
        <Reading deck={deck} onBack={() => setDeck(null)} />
      ) : (
        <ul className="dm-decks" aria-label="Chọn bộ bài">
          {DECKS.map((d) => (
            <li key={d.id}>
              <button type="button" id={`deck-${d.id}`} className="dm-deck" onClick={() => setDeck(d)}>
                <span className="dm-cover">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={d.back} alt="" width={600} height={930} />
                  {d.kind === "text" && d.isDefault && <span className="dm-badge">Mặc định</span>}
                </span>
                <span className="dm-name">{d.name}</span>
                <span className="dm-note">{d.note}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
