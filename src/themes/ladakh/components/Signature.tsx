import { Clover } from "./Doodles";

export default function Signature({ className = "" }: { className?: string }) {
  return (
    <p className={`font-hand text-2xl leading-snug text-wisteria ${className}`}>
      Từ trái tim tới trái tim,
      <span className="mt-1 flex items-center gap-2 text-3xl text-grass">
        Ngọc <Clover className="size-7" />
      </span>
    </p>
  );
}
