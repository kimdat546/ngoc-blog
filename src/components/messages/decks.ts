import { FOREST_CARDS, type MessageCard } from "./forestCards";

// "Thông điệp hôm nay" (new feature #2). Two kinds of decks: text cards, or photos of a real deck.

export interface PictureCard {
  src: string;
  alt: string;
}

interface DeckBase {
  id: string;
  name: string;
  note: string;
  /** Card back, also used as the cover in the deck list */
  back: string;
}

export type Deck = DeckBase & ({ kind: "text"; isDefault?: boolean; cards: MessageCard[] } | { kind: "picture"; cards: PictureCard[] });

/** Photos live in public/images/messages/<id>/01.webp, 02.webp… */
const photos = (id: string, name: string, count: number): PictureCard[] =>
  Array.from({ length: count }, (_, i) => ({ src: `/images/messages/${id}/${String(i + 1).padStart(2, "0")}.webp`, alt: `${name}, lá số ${i + 1}` }));

const ALL_DECKS: Deck[] = [
  {
    id: "la-thu-tu-khu-rung",
    name: "Lá thư từ khu rừng",
    note: "Lời nhắn dịu dàng cho ngày hôm nay",
    back: "/images/messages/la-thu-tu-khu-rung.webp",
    kind: "text",
    isDefault: true,
    cards: FOREST_CARDS,
  },
  // Waiting for Ngọc's photos: drop them in the folder above and set the count.
  { id: "co-gio", name: "Cờ gió", note: "Mỗi lá bài là một tấm hình", back: "/images/messages/co-gio.svg", kind: "picture", cards: photos("co-gio", "Cờ gió", 0) },
];

/** Decks without cards yet stay hidden. */
export const DECKS = ALL_DECKS.filter((deck) => deck.cards.length > 0);

/** n different cards, every card equally likely. Nothing about the reader, the day or past draws is used or kept. */
export function drawCards<T>(cards: readonly T[], n: number): T[] {
  const pool = [...cards];
  return Array.from({ length: Math.min(n, pool.length) }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
}

export const pickOne = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

// Ngọc's own words (doc section 5 + prototype); one set is picked at random each time.
export const INTROS = [
  "Không có sự trùng hợp nào là ngẫu nhiên. Ở đây không có tính toán hay theo dõi, chỉ có thông điệp đến với bạn đúng lúc bạn cần.",
  "Không có gì được lưu lại hay tính toán từ những lần bạn ghé qua. Chỉ có bạn, khoảnh khắc này và thông điệp dành cho bạn. Thông điệp sẽ đến với bạn một cách tự nhiên, đúng nhất, phù hợp nhất vào lúc bạn cần nhất.",
  "Mỗi lần ghé lại đều có lý do của nó. Chọn một bộ bài, tĩnh lại một chút, rồi để thông điệp tìm đến bạn.",
];

export const CALM_LINES = [
  ["Hít một hơi thật chậm…", "Không có sự trùng hợp nào là ngẫu nhiên.", "Khi thấy sẵn sàng, chạm vào lá bài gọi tên bạn."],
  ["Thả lỏng đôi vai, thở chậm lại…", "Thông điệp đến vào lúc bạn cần nhất.", "Chạm vào lá bài khi bạn thấy phù hợp."],
  ["Lắng nghe trái tim mình một chút…", "Ở đây không có tính toán, chỉ có điều dành cho bạn.", "Khi sẵn sàng, hãy chọn lá bài của mình."],
];
