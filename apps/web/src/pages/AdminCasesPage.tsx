import { useModerationCases, useActOnCase } from '../lib/hooks';
import { Button, Screen } from '../components/ui';
import { theme } from '../theme';

const ACTIONS: { action: string; label: string; justification: string }[] = [
  { action: 'WARN', label: 'Warn', justification: 'Warning issued after review' },
  { action: 'RESTRICT', label: 'Restrict', justification: 'Restricted pending further review' },
  { action: 'BAN', label: 'Ban', justification: 'Banned for policy violation' },
  { action: 'DISMISS', label: 'Dismiss', justification: 'Reviewed — no action needed' },
];

export function AdminCasesPage() {
  const { data: cases = [], isLoading } = useModerationCases();
  const act = useActOnCase();

  if (isLoading) return <Screen subtitle="Loading cases…" />;

  return (
    <Screen title="Moderation queue" subtitle={`${cases.length} open`}>
      {cases.length === 0 && <p style={{ color: theme.muted }}>Nothing to review. 🎉</p>}
      {cases.map((c) => (
        <div
          key={c.id}
          style={{
            border: `1px solid ${theme.border}`,
            borderRadius: theme.radius,
            padding: 16,
            marginBottom: 16,
          }}
        >
          <strong>{c.subject.profile?.displayName ?? c.subject.id}</strong>
          <p style={{ color: theme.muted, fontSize: 13, margin: '4px 0' }}>
            severity {c.severity} · {c.source} · status {c.subject.status} · {c.reports.length}{' '}
            report(s)
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {ACTIONS.map((a) => (
              <Button
                key={a.action}
                variant="ghost"
                disabled={act.isPending}
                style={{ width: 'auto' }}
                onClick={() =>
                  act.mutate({ id: c.id, action: a.action, justification: a.justification })
                }
              >
                {a.label}
              </Button>
            ))}
          </div>
        </div>
      ))}
    </Screen>
  );
}
