import type { ReactNode } from "react";
import { FiMail, FiMapPin } from "react-icons/fi";
import type { ThemeId } from "@/themes/registry";
import FlagString from "@/themes/ladakh/components/FlagString";
import Snowfall from "@/themes/lapland/home/Snowfall";
import ContactForm from "./ContactForm";
import { CONTACT_EMAIL } from "./limits";
import "./contact.css";

const DECOR: Record<ThemeId, ReactNode> = {
  forest: <Fireflies />,
  ladakh: <FlagString className="ct-flags" height={70} sag={16} />,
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
