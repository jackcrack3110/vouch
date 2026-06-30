import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useReputationEligible, useSubmitReputation } from '../lib/hooks';
import { ApiError } from '../lib/api';
import { Button, ErrorText, Screen } from '../components/ui';
import { theme } from '../theme';

/**
 * Double-blind structured feedback. No free text — only signals from the
 * catalog. Negatives are submitted privately (they never appear on a profile).
 */
export function FeedbackPage() {
  const { id: matchId = '' } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useReputationEligible(matchId);
  const submit = useSubmitReputation(matchId);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState('');

  const toggle = (key: string) =>
    setSelected((s) => {
      const next = new Set(s);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });

  if (isLoading || !data) return <Screen subtitle="Loading…" />;

  if (!data.canReview) {
    return (
      <Screen title="Feedback">
        <p style={{ color: theme.muted }}>
          {data.alreadySubmitted
            ? 'You’ve already shared feedback for this match. It stays private until you both submit.'
            : 'Feedback isn’t available for this match yet.'}
        </p>
        <Button variant="ghost" onClick={() => navigate(`/app/matches/${matchId}`)}>
          Back to chat
        </Button>
      </Screen>
    );
  }

  const positives = data.eligibleSignals.filter((s) => s.polarity === 'POSITIVE');
  const negatives = data.eligibleSignals.filter((s) => s.polarity === 'NEGATIVE');

  const onSubmit = async () => {
    setError('');
    try {
      await submit.mutateAsync([...selected]);
      navigate(`/app/matches/${matchId}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not submit');
    }
  };

  const Chip = ({ s }: { s: { key: string; label: string } }) => {
    const on = selected.has(s.key);
    return (
      <button
        onClick={() => toggle(s.key)}
        style={{
          padding: '8px 14px',
          borderRadius: 999,
          border: `1px solid ${on ? theme.indigo : theme.border}`,
          background: on ? theme.indigo : 'transparent',
          color: on ? '#fff' : theme.ink,
          cursor: 'pointer',
          fontWeight: 600,
          margin: 4,
          fontFamily: theme.font,
        }}
      >
        {s.label}
      </button>
    );
  };

  return (
    <Screen
      title={`How was ${data.counterpart.name}?`}
      subtitle="Private & double-blind. No free text."
    >
      <p style={{ fontWeight: 600, marginBottom: 4 }}>What went well</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', marginBottom: 16 }}>
        {positives.map((s) => (
          <Chip key={s.key} s={s} />
        ))}
      </div>

      {negatives.length > 0 && (
        <>
          <p style={{ fontWeight: 600, marginBottom: 4 }}>
            Anything off? (private — never shown on their profile)
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', marginBottom: 16 }}>
            {negatives.map((s) => (
              <Chip key={s.key} s={s} />
            ))}
          </div>
        </>
      )}

      <Button onClick={onSubmit} disabled={submit.isPending || selected.size === 0}>
        {submit.isPending ? 'Submitting…' : 'Submit feedback'}
      </Button>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
