import type { ReactNode } from "react";
import { FiMail, FiMapPin } from "react-icons/fi";
import type { ThemeId } from "@/themes/registry";
import Snowfall from "@/themes/lapland/home/Snowfall";
import ContactForm from "./ContactForm";
import { CONTACT_EMAIL } from "./limits";
import "./contact.css";

const DECOR: Record<ThemeId, ReactNode> = {
  forest: <Fireflies />,
  ladakh: <Flags />,
  christmas: <Snowfall n={16} />,
};

/** Homepage "Liên hệ" (#contact), above the footer. Same words and layout in every theme; contact.css sets the colours. */
export default function ContactSection({ theme }: { theme: ThemeId }) {
  return (
    <section id="contact" className="ct" data-look={theme} aria-labelledby="contact-title">
      {DECOR[theme]}
      <div className="ct-in">
        <h2 id="contact-title" className="ct-title">Liên hệ</h2>
        <div className="ct-grid">
          <div>
            <p className="ct-lead">Bạn có điều muốn hỏi, muốn kể, hay chỉ muốn chào một tiếng? Gửi lời nhắn cho Ngọc nhé.</p>
            <a href={`mailto:${CONTACT_EMAIL}`} className="ct-row ct-link">
              <span className="ct-icon" aria-hidden="true"><FiMail /></span>
              <span>
                <span className="ct-row-label">Email</span>
                {CONTACT_EMAIL}
              </span>
            </a>
            <p className="ct-row">
              <span className="ct-icon" aria-hidden="true"><FiMapPin /></span>
              Khu rừng nhỏ của Ngọc
            </p>
          </div>
          <ContactForm />
        </div>
      </div>
    </section>
  );
}

function Fireflies() {
  return (
    <div className="ct-flies" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 29 + 6) % 97}%`, top: `${(i * 41 + 12) % 88}%`, animationDelay: `${-i * 0.9}s`, animationDuration: `${4 + (i % 3)}s` }} />
      ))}
    </div>
  );
}

// The Lungta order: blue, white, red, green, yellow.
const FLAGS = ["#5d8fc7", "#f6f1e3", "#c05a4e", "#5b9a61", "#e8c25a"];

function Flags() {
  return (
    <svg className="ct-flags" viewBox="0 0 1200 70" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <path d="M0 6 Q300 34 600 14 T1200 8" fill="none" stroke="#d9cfb4" strokeWidth="1.5" />
      {Array.from({ length: 24 }, (_, i) => {
        const x = 14 + i * 50;
        // y on the string: the quadratic for the left half, its mirrored continuation for the right half
        const t = (x % 600) / 600;
        const [a, b, c] = x < 600 ? [6, 34, 14] : [14, -6, 8];
        const y = (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
        return <path key={i} d={`M${x} ${y} h26 l-2 30 q-11 -5 -22 0 z`} fill={FLAGS[i % FLAGS.length]} opacity="0.92" />;
      })}
    </svg>
  );
}
