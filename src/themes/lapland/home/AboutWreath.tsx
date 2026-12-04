import KnitBand from './KnitBand';
import Snowfall from './Snowfall';
import { Holly, WreathDecor } from './xmas';
import { Prop } from './props';

const TAGS = ['Kể chuyện', 'Thiên nhiên', 'Nhật ký nhỏ', 'Ảnh chụp', 'Giáng sinh'];

/** "Về Ngọc": the painted Ngọc + poodle on their snowy bench inside a round spruce wreath (warm porch light at night), the intro on a Christmas card. */
export default function AboutWreath() {
  return (
    <section id="about" className="lp-section lp-about" aria-labelledby="lp-about-h">
      <KnitBand className="lp-about-knit text-lingonberry/70" />
      <div className="container mx-auto px-5 sm:px-6 grid gap-12 lg:grid-cols-[minmax(0,400px)_1fr] items-center max-w-6xl relative z-[1]">
        <div className="lp-wreath lp-wreath-scene mx-auto">
          <div className="lp-wreath-window" aria-hidden="true">
            <span className="lp-ww-sky" />
            <Snowfall n={12} className="lp-ww-snow" />
            <span className="lp-ww-ground" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/lapland/poodle-240.webp" alt="" className="lp-ww-poodle" loading="lazy" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/lapland/girl-360.webp" alt="" className="lp-ww-girl is-day" loading="lazy" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/lapland/girl-gaze-360.webp" alt="" className="lp-ww-girl is-night" loading="lazy" />
          </div>
          <span className="sr-only">Ngọc ngồi trên ghế gỗ trong tuyết, ôm cốc ca cao, bé cún mặc áo len bên cạnh</span>
          <WreathDecor />
        </div>
        <div className="lp-about-card">
          <Holly className="lp-about-holly" />
          <Prop name="mittens-red" className="lp-about-mittens lp-sway lp-sway-slow" />
          <Prop name="gift-stripe" className="lp-about-gift" />
          <p className="lp-label lp-xlabel text-lingonberry">Chủ nhà mùa Noel</p>
          <h2 id="lp-about-h" className="lp-title lp-h2 text-fjord">Về Ngọc</h2>
          <p className="mt-4 text-lg text-ink/85 leading-relaxed">
            Chào bạn, mình là Ngọc. Blog này là góc nhỏ để mình kể chuyện, viết lại những điều nhỏ xíu làm một ngày trở nên dịu dàng hơn,
            và giữ lại vài khoảnh khắc đẹp của thiên nhiên.
          </p>
          <p className="mt-3 text-lg text-ink/85 leading-relaxed">
            Tháng Mười Hai này, căn nhà của blog khoác áo Giáng sinh: tuyết, dây đèn lấp lánh, cây thông nhỏ với mấy món quà dưới gốc,
            và những đêm ngồi ngoài hiên với cốc ca cao chờ cực quang. Cứ tự nhiên như ở nhà nhé.
          </p>
          <p className="lp-hand text-birch text-xl mt-5">— Ngọc &amp; bé cún, ôm bạn thật ấm ♥</p>
          <ul className="mt-6 flex flex-wrap gap-3">
            {TAGS.map((t, i) => <li key={t} className="lp-gift-tag" style={{ ['--r' as string]: `${((i % 3) - 1) * 1.5}deg` }}>{t}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}
