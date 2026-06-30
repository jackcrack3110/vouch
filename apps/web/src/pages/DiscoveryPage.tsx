import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDiscover, useSwipe, type Candidate } from '../lib/hooks';
import { Screen } from '../components/ui';
import { TrustMeter } from '../components/TrustMeter';
import { MatchModal } from '../components/MatchModal';

const prettyPrompt = (key: string) => key.replace(/_/g, ' ');

export function DiscoveryPage() {
  const navigate = useNavigate();
  const { data: candidates = [], isLoading, refetch } = useDiscover();
  const swipe = useSwipe();
  const [index, setIndex] = useState(0);
  const [match, setMatch] = useState<{ name: string; matchId: string } | null>(null);

  const current: Candidate | undefined = candidates[index];

  const act = async (action: 'LIKE' | 'PASS') => {
    if (!current) return;
    const who = current.displayName;
    const res = await swipe.mutateAsync({ targetId: current.id, action });
    if (res.matched && res.matchId) setMatch({ name: who, matchId: res.matchId });
    const next = index + 1;
    if (next >= candidates.length) {
      setIndex(0);
      await refetch();
    } else {
      setIndex(next);
    }
  };

  if (isLoading) return <Screen subtitle="Finding people…" />;

  if (!current) {
    return (
      <Screen title="That's everyone for now">
        <div className="card" style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 32, margin: '4px 0' }}>🌱</p>
          <p style={{ color: 'var(--muted)', margin: 0 }}>
            New people join every day — check back soon.
          </p>
        </div>
        {match && (
          <MatchModal
            name={match.name}
            onMessage={() => navigate(`/app/matches/${match.matchId}`)}
            onClose={() => setMatch(null)}
          />
        )}
      </Screen>
    );
  }

  return (
    <Screen title="Discover">
      <div className="disc-card">
        {current.photos[0] ? (
          <img className="disc-photo" src={current.photos[0]} alt={current.displayName} />
        ) : (
          <div
            className="disc-photo"
            style={{ display: 'grid', placeItems: 'center', color: '#fff', fontSize: 64 }}
          >
            {current.displayName.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="disc-overlay">
          <h2 className="disc-name">
            {current.displayName}
            {current.verified && <span title="Verified">✅</span>}
          </h2>
          {current.city && <p className="disc-city">{current.city}</p>}
          <div style={{ marginTop: 10 }}>
            <TrustMeter displayState={current.trust.displayState} badges={current.trust.badges} />
          </div>
        </div>
      </div>

      {(current.bio || current.prompts.length > 0) && (
        <div className="card" style={{ marginTop: 14 }}>
          {current.bio && <p style={{ marginTop: 0 }}>{current.bio}</p>}
          {current.prompts.map((p, i) => (
            <div key={i} className="disc-prompt">
              <div className="disc-prompt__q">{prettyPrompt(p.promptKey)}</div>
              <div>{p.answer}</div>
            </div>
          ))}
        </div>
      )}

      <div className="disc-actions">
        <button
          className="disc-fab disc-fab--pass"
          onClick={() => act('PASS')}
          disabled={swipe.isPending}
          aria-label="Pass"
        >
          ✕
        </button>
        <button
          className="disc-fab disc-fab--like"
          onClick={() => act('LIKE')}
          disabled={swipe.isPending}
          aria-label="Like"
        >
          ♥
        </button>
      </div>

      {match && (
        <MatchModal
          name={match.name}
          onMessage={() => navigate(`/app/matches/${match.matchId}`)}
          onClose={() => setMatch(null)}
        />
      )}
    </Screen>
  );
}
