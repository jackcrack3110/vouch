import { usePendingVerifications, useDecideVerification } from '../lib/hooks';
import { Button, Screen } from '../components/ui';
import { theme } from '../theme';

/** Founder-only L2 review queue (role ADMIN enforced by the API too). */
export function AdminVerificationsPage() {
  const { data: pending = [], isLoading } = usePendingVerifications();
  const decide = useDecideVerification();

  if (isLoading) return <Screen subtitle="Loading queue…" />;

  return (
    <Screen title="Verification queue" subtitle={`${pending.length} pending`}>
      {pending.length === 0 && <p style={{ color: theme.muted }}>Nothing to review. 🎉</p>}
      {pending.map((v) => (
        <div
          key={v.id}
          style={{
            border: `1px solid ${theme.border}`,
            borderRadius: theme.radius,
            padding: 16,
            marginBottom: 16,
          }}
        >
          <strong>{v.displayName ?? v.userId}</strong>
          {v.selfieUrl && (
            <img
              src={v.selfieUrl}
              alt="selfie"
              style={{
                display: 'block',
                width: '100%',
                borderRadius: theme.radius,
                margin: '12px 0',
              }}
            />
          )}
          <div style={{ display: 'flex', gap: 12 }}>
            <Button
              variant="ghost"
              disabled={decide.isPending}
              onClick={() =>
                decide.mutate({ id: v.id, decision: 'reject', reason: 'Unclear selfie' })
              }
            >
              Reject
            </Button>
            <Button
              disabled={decide.isPending}
              onClick={() => decide.mutate({ id: v.id, decision: 'approve' })}
            >
              Approve
            </Button>
          </div>
        </div>
      ))}
    </Screen>
  );
}
