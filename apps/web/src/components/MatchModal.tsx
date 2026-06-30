import { useMemo } from 'react';

const COLORS = ['#FF6F61', '#FF9A5A', '#4FC3B5', '#6B57E0', '#FFFFFF'];

/** Full-screen "It's a match!" celebration with confetti. */
export function MatchModal({
  name,
  onMessage,
  onClose,
}: {
  name: string;
  onMessage: () => void;
  onClose: () => void;
}) {
  // generated once per mount so the confetti is varied but stable while shown
  const pieces = useMemo(
    () =>
      Array.from({ length: 30 }, () => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        duration: 1.8 + Math.random() * 1.6,
        size: 6 + Math.random() * 9,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      })),
    [],
  );

  return (
    <div className="match-overlay" role="dialog" aria-label="It's a match">
      <div className="match-confetti" aria-hidden>
        {pieces.map((p, i) => (
          <span
            key={i}
            className="confetti"
            style={{
              left: `${p.left}%`,
              width: p.size,
              height: p.size * 0.6,
              background: p.color,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}
      </div>

      <div className="match-card">
        <div className="match-hearts" aria-hidden>
          💜
        </div>
        <h1 className="match-title">It&rsquo;s a match!</h1>
        <p className="match-sub">
          You and <strong>{name}</strong> vouched for each other.
        </p>
        <button className="btn btn--primary" onClick={onMessage}>
          Send a message
        </button>
        <button className="btn btn--ghost" style={{ color: '#fff' }} onClick={onClose}>
          Keep swiping
        </button>
      </div>
    </div>
  );
}
