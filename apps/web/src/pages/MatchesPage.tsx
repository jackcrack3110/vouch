import { useNavigate } from 'react-router-dom';
import { useMatches } from '../lib/hooks';
import { Button, Screen } from '../components/ui';
import { theme } from '../theme';

export function MatchesPage() {
  const navigate = useNavigate();
  const { data: matches = [], isLoading } = useMatches();

  if (isLoading) return <Screen subtitle="Loading matches…" />;

  return (
    <Screen title="Matches">
      {matches.length === 0 && (
        <p style={{ color: theme.muted }}>No matches yet — keep discovering!</p>
      )}
      {matches.map((m) => (
        <button
          key={m.matchId}
          onClick={() => navigate(`/app/matches/${m.matchId}`)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            width: '100%',
            textAlign: 'left',
            background: 'transparent',
            border: `1px solid ${theme.border}`,
            borderRadius: theme.radius,
            padding: 12,
            marginBottom: 10,
            cursor: 'pointer',
            fontFamily: theme.font,
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: m.counterpart.photo
                ? `center/cover url(${m.counterpart.photo})`
                : theme.border,
              flexShrink: 0,
            }}
          />
          <div style={{ overflow: 'hidden' }}>
            <strong style={{ color: theme.ink }}>{m.counterpart.displayName}</strong>
            <p
              style={{
                margin: '2px 0 0',
                color: theme.muted,
                fontSize: 14,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {m.lastMessage
                ? `${m.lastMessage.fromMe ? 'You: ' : ''}${m.lastMessage.body}`
                : m.status === 'PENDING_OPEN'
                  ? m.canOpen
                    ? 'Say hi 👋'
                    : 'Waiting for her to say hi'
                  : 'Start chatting'}
            </p>
          </div>
        </button>
      ))}
      <Button variant="ghost" onClick={() => navigate('/app')}>
        Back home
      </Button>
    </Screen>
  );
}
