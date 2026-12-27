// Each group sits on one pool of reflected light. Place the far row first.
// left, baseline, width, height (percent of the cluster)
const groups = [
  [[17, 18, 17, 60], [53, 24, 15, 58], [32, 12, 19, 81], [0, 8, 18, 39], [72, 9, 17, 55], [46, 0, 19, 33]],
  [[25, 20, 14, 60], [64, 21, 17, 66], [43, 12, 19, 77], [7, 8, 17, 52], [76, 3, 19, 37], [30, 0, 18, 36]],
];

export default function Candles({ scene }: { scene: 'cave' | 'lake' }) {
  return (
    <div className={`lk-candles lk-candles-${scene}`} aria-hidden="true">
      {groups.map((group, side) => (
        <div key={side} className="lk-cluster">
          {group.slice(0, scene === 'lake' ? 5 : 6).map(([x, y, w, h], i) => (
            <i key={i} className="lk-candle" style={{ left: x + '%', bottom: y + '%', width: w + '%', height: h + '%' }}>
              <span className="lk-flame" style={{ animationDelay: `-${i * 0.83 + side * 0.5}s` }} />
            </i>
          ))}
        </div>
      ))}
    </div>
  );
}
