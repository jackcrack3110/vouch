import { useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSubmitSelfie, useVerifyStatus } from '../lib/hooks';
import { uploadFile } from '../lib/upload';
import { Button, ErrorText, Screen } from '../components/ui';
import { theme } from '../theme';

/**
 * L2 verification: capture a selfie, upload to R2, submit for manual founder
 * review. No automated liveness vendor in MVP.
 */
export function VerifyPage() {
  const navigate = useNavigate();
  const { data: status } = useVerifyStatus();
  const submit = useSubmitSelfie();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const l2 = status?.l2;
  const isVerified = status?.highestVerification === 'L2_SELFIE';

  const onPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const { key } = await uploadFile(file, 'selfie');
      await submit.mutateAsync(key);
    } catch {
      setError('Upload failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (isVerified) {
    return (
      <Screen title="You’re verified ✅">
        <p style={{ color: theme.muted }}>Your identity has been confirmed.</p>
        <Button onClick={() => navigate('/app', { replace: true })}>Start meeting people</Button>
      </Screen>
    );
  }

  return (
    <Screen title="Get verified" subtitle="A quick selfie keeps Vouch trustworthy.">
      <div
        style={{
          border: `1px solid ${theme.border}`,
          borderRadius: theme.radius,
          padding: 20,
          marginBottom: 16,
        }}
      >
        {l2?.status === 'PENDING' ? (
          <p style={{ margin: 0 }}>
            ⏳ Your selfie is under review. We’ll let you in once approved.
          </p>
        ) : l2?.status === 'FAILED' ? (
          <p style={{ margin: 0, color: theme.coral }}>
            Your last submission wasn’t approved{l2.reason ? `: ${l2.reason}` : ''}. Please try
            again.
          </p>
        ) : (
          <p style={{ margin: 0, color: theme.muted }}>
            Take a clear, well-lit selfie. We review it manually and delete the image afterwards.
          </p>
        )}
      </div>

      {l2?.status !== 'PENDING' && (
        <label
          style={{
            display: 'block',
            textAlign: 'center',
            padding: '13px 16px',
            borderRadius: theme.radius,
            background: theme.indigo,
            color: '#fff',
            fontWeight: 600,
            cursor: busy ? 'not-allowed' : 'pointer',
            opacity: busy ? 0.6 : 1,
          }}
        >
          {busy ? 'Uploading…' : 'Take / upload selfie'}
          <input
            type="file"
            accept="image/*"
            capture="user"
            onChange={onPick}
            hidden
            disabled={busy}
          />
        </label>
      )}

      <Button
        variant="ghost"
        onClick={() => navigate('/app', { replace: true })}
        style={{ marginTop: 12 }}
      >
        Continue to app
      </Button>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
