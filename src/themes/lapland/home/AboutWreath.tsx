/** "Về Ngọc": portrait in a round knitted wreath, a short intro, spruce tags on frost. */
export default function AboutWreath() {
  return (
    <section id="about" className="lp-section lp-paper" aria-labelledby="lp-about-h">
      <div className="container mx-auto px-5 sm:px-6 grid gap-10 lg:grid-cols-[minmax(0,380px)_1fr] items-center max-w-5xl">
        <div className="lp-wreath mx-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/chibi.png" alt="Ngọc" className="lp-wreath-img" loading="lazy" />
        </div>
        <div>
          <p className="lp-label text-lingonberry">Chủ nhà</p>
          <h2 id="lp-about-h" className="lp-title lp-h2 text-fjord">Về Ngọc</h2>
          <p className="mt-4 text-lg text-ink/85 leading-relaxed">
            Chào bạn, mình là Ngọc. Blog này là góc nhỏ để mình kể chuyện, viết lại những điều nhỏ xíu làm một ngày trở nên dịu dàng hơn,
            và giữ lại vài khoảnh khắc đẹp của thiên nhiên.
          </p>
          <p className="mt-3 text-lg text-ink/85 leading-relaxed">
            Tháng Mười Hai này, căn nhà của blog khoác áo mùa đông: tuyết, đèn vàng ở cửa sổ, và những đêm ngồi ngoài hiên chờ cực quang.
            Cứ tự nhiên như ở nhà nhé.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {['Kể chuyện', 'Thiên nhiên', 'Nhật ký nhỏ', 'Ảnh chụp', 'Mùa đông'].map((t) => <li key={t} className="lp-tag">{t}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}
