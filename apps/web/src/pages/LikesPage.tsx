import { useNavigate } from 'react-router-dom';
import { useWhoLikedMe } from '../lib/hooks';
import { Button, Screen } from '../components/ui';
import { theme } from '../theme';

/** "Who liked you" — premium reveals profiles; free sees a count + upsell. */
export function LikesPage() {
  const navigate = useNavigate();
  const { data, isLoading } = useWhoLikedMe();

  if (isLoading || !data) return <Screen subtitle="Loading…" />;

  if (data.locked) {
    return (
      <Screen
        title="Who likes you"
        subtitle={`${data.count} ${data.count === 1 ? 'person likes' : 'people like'} you`}
      >
        <div
          style={{
            border: `1px solid ${theme.border}`,
            borderRadius: theme.radius,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <p style={{ fontSize: 32, margin: 0 }}>🔒</p>
          <p>Upgrade to Premium to see who they are.</p>
          <Button onClick={() => navigate('/app/upgrade')}>See who likes you</Button>
        </div>
        <Button variant="ghost" onClick={() => navigate('/app')} style={{ marginTop: 12 }}>
          Back home
        </Button>
      </Screen>
    );
  }

  return (
    <Screen title="Who likes you" subtitle={`${data.count} waiting`}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {data.profiles.map((p) => (
          <button
            key={p.id}
            onClick={() => navigate('/app/discover')}
            style={{
              border: `1px solid ${theme.border}`,
              borderRadius: theme.radius,
              padding: 0,
              overflow: 'hidden',
              cursor: 'pointer',
              background: 'transparent',
            }}
          >
            {p.photo && (
              <img
                src={p.photo}
                alt=""
                style={{ width: '100%', aspectRatio: '1', objectFit: 'cover' }}
              />
            )}
            <div style={{ padding: 8, textAlign: 'left' }}>
              <strong>{p.displayName}</strong>
              {p.city && <p style={{ margin: 0, color: theme.muted, fontSize: 13 }}>{p.city}</p>}
            </div>
          </button>
        ))}
      </div>
      <Button variant="ghost" onClick={() => navigate('/app')} style={{ marginTop: 12 }}>
        Back home
      </Button>
    </Screen>
  );
}
