import { SIGNAL_CATALOG, type SignalKey } from '@vouch/shared';
import { theme } from '../theme';

/**
 * Public trust display. Shows positive badges only once SCORED; otherwise the
 * neutral "Building Reputation" state. Negative signals are NEVER shown here.
 */
export function TrustMeter({ displayState, badges }: { displayState: string; badges: string[] }) {
  if (displayState !== 'SCORED' || badges.length === 0) {
    return (
      <span
        style={{
          display: 'inline-block',
          padding: '4px 12px',
          borderRadius: 999,
          background: '#F1F0F8',
          color: theme.muted,
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        🌱 Building Reputation
      </span>
    );
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {badges.map((b) => (
        <span
          key={b}
          style={{
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: 999,
            background: theme.teal,
            color: '#fff',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          ✓ {SIGNAL_CATALOG[b as SignalKey]?.label ?? b}
        </span>
      ))}
    </div>
  );
}
