// Width and elevation in percent of each pool of light. Leave space between the rims.
const groups = {
  cave: [
    [[14, 7], [16, 18], [18, 11], [14, 0], [16, 21], [14, 8]],
    [[14, 8], [16, 17], [14, 0], [18, 12], [16, 20], [14, 4]],
  ],
  lake: [
    [[17, 8], [18, 17], [21, 12], [16, 20], [18, 6]],
    [[17, 6], [16, 19], [20, 12], [19, 16], [18, 4]],
  ],
};

export default function Candles({ scene }: { scene: 'cave' | 'lake' }) {
  return (
    <div className={`lk-candles lk-candles-${scene}`} aria-hidden="true">
      {groups[scene].map((group, side) => (
        <div key={side} className="lk-cluster">
          {group.map(([width, elevation], i) => (
            <i key={i} className="lk-candle" style={{ width: width + '%', bottom: elevation + '%' }}>
              <span className="lk-flame" style={{ animationDelay: `-${i * 0.83 + side * 0.5}s` }} />
            </i>
          ))}
        </div>
      ))}
    </div>
  );
}
