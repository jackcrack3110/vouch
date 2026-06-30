import { useNavigate } from 'react-router-dom';
import { useMe, useMyTrust, useVerifyStatus } from '../lib/hooks';
import { useAuth } from '../auth/AuthProvider';
import { Button, Screen } from '../components/ui';
import { TrustMeter } from '../components/TrustMeter';

/** Profile hub: identity, trust, verification, plan, and account actions. */
export function HomePage() {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const { data: verify } = useVerifyStatus();
  const { data: trust } = useMyTrust();
  const { signOut } = useAuth();

  const isVerified = verify?.highestVerification === 'L2_SELFIE';
  const pending = verify?.l2?.status === 'PENDING';
  const name = me?.profile?.displayName ?? 'there';

  return (
    <Screen>
      <div className="hub-avatar">{name.charAt(0).toUpperCase()}</div>
      <h1 className="hub-name">{name}</h1>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 18 }}>
        <TrustMeter displayState={trust?.displayState ?? 'BUILDING'} badges={trust?.badges ?? []} />
        {me?.premium && <span className="pill pill--coral">✨ Premium</span>}
      </div>

      {!isVerified && (
        <div className="card" style={{ marginBottom: 14 }}>
          {pending ? (
            <p style={{ margin: 0 }}>
              ⏳ Verification under review — Discovery unlocks once approved.
            </p>
          ) : (
            <>
              <strong>Get verified</strong>
              <p style={{ color: 'var(--muted)', fontSize: 14, margin: '4px 0 12px' }}>
                A quick selfie unlocks Discovery and earns you a verified badge.
              </p>
              <Button onClick={() => navigate('/verify')}>Verify my identity</Button>
            </>
          )}
        </div>
      )}

      {!me?.premium && (
        <div className="card" style={{ marginBottom: 14 }}>
          <div className="row">
            <div>
              <strong>Vouch Premium</strong>
              <p style={{ color: 'var(--muted)', fontSize: 14, margin: '4px 0 0' }}>
                Unlimited likes · see who likes you · advanced filters
              </p>
            </div>
            <Button
              variant="outline"
              style={{ width: 'auto' }}
              onClick={() => navigate('/app/upgrade')}
            >
              Upgrade
            </Button>
          </div>
        </div>
      )}

      {me?.role === 'ADMIN' && (
        <div className="card" style={{ marginBottom: 14 }}>
          <strong>Admin</strong>
          <Button
            variant="ghost"
            onClick={() => navigate('/admin/verifications')}
            style={{ marginTop: 6 }}
          >
            Verification queue
          </Button>
          <Button variant="ghost" onClick={() => navigate('/admin/cases')}>
            Moderation queue
          </Button>
        </div>
      )}

      <Button variant="ghost" onClick={() => navigate('/app/settings')}>
        Settings &amp; privacy
      </Button>
      <Button variant="ghost" onClick={signOut}>
        Sign out
      </Button>
    </Screen>
  );
}
