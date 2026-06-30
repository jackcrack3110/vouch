import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCheckout, useSubscription } from '../lib/hooks';
import { Button, ErrorText, Screen } from '../components/ui';
import { theme } from '../theme';

const PERKS = [
  'Unlimited likes',
  'See who liked you',
  'Advanced filters (religion, community, language)',
];

export function UpgradePage() {
  const navigate = useNavigate();
  const { data: sub } = useSubscription();
  const checkout = useCheckout();
  const [error, setError] = useState('');

  const upgrade = async () => {
    setError('');
    try {
      const res = await checkout.mutateAsync();
      if (res.shortUrl) window.open(res.shortUrl, '_blank');
      else setError('Checkout link unavailable — payments may not be configured yet.');
    } catch {
      setError('Could not start checkout.');
    }
  };

  if (sub?.isPremium) {
    return (
      <Screen title="You’re Premium ✨">
        <p style={{ color: theme.muted }}>All Premium features are unlocked. Thank you!</p>
        <Button variant="ghost" onClick={() => navigate('/app')}>
          Back home
        </Button>
      </Screen>
    );
  }

  return (
    <Screen title="Vouch Premium" subtitle="Meet more people, faster.">
      <div
        style={{
          border: `1px solid ${theme.border}`,
          borderRadius: theme.radius,
          padding: 20,
          marginBottom: 16,
        }}
      >
        {PERKS.map((p) => (
          <p key={p} style={{ margin: '8px 0' }}>
            <span style={{ color: theme.teal, fontWeight: 700 }}>✓</span> {p}
          </p>
        ))}
      </div>
      <Button onClick={upgrade} disabled={checkout.isPending}>
        {checkout.isPending ? 'Starting…' : 'Upgrade to Premium'}
      </Button>
      <Button variant="ghost" onClick={() => navigate('/app')} style={{ marginTop: 8 }}>
        Maybe later
      </Button>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
