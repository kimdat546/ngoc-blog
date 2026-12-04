import { WreathDecor, XmasTree } from './xmas';

/** "Về Ngọc": portrait in a round knitted wreath, a short intro, spruce tags on frost. */
export default function AboutWreath() {
  return (
    <section id="about" className="lp-section lp-paper" aria-labelledby="lp-about-h">
      <div className="container mx-auto px-5 sm:px-6 grid gap-10 lg:grid-cols-[minmax(0,340px)_1fr_220px] items-center max-w-6xl">
        <div className="lp-wreath mx-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/chibi.png" alt="Ngọc" className="lp-wreath-img" loading="lazy" />
          <WreathDecor />
        </div>
        <div>
          <p className="lp-label lp-xlabel text-lingonberry">Chủ nhà mùa Noel</p>
          <h2 id="lp-about-h" className="lp-title lp-h2 text-fjord">Về Ngọc</h2>
          <p className="mt-4 text-lg text-ink/85 leading-relaxed">
            Chào bạn, mình là Ngọc. Blog này là góc nhỏ để mình kể chuyện, viết lại những điều nhỏ xíu làm một ngày trở nên dịu dàng hơn,
            và giữ lại vài khoảnh khắc đẹp của thiên nhiên.
          </p>
          <p className="mt-3 text-lg text-ink/85 leading-relaxed">
            Tháng Mười Hai này, căn nhà của blog khoác áo Giáng sinh: tuyết, dây đèn lấp lánh, cây thông nhỏ với mấy món quà dưới gốc, và những đêm ngồi ngoài hiên chờ cực quang.
            Cứ tự nhiên như ở nhà nhé.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {['Kể chuyện', 'Thiên nhiên', 'Nhật ký nhỏ', 'Ảnh chụp', 'Giáng sinh'].map((t) => <li key={t} className="lp-tag">{t}</li>)}
          </ul>
        </div>
        <XmasTree className="lp-about-tree" />
      </div>
    </section>
  );
}
