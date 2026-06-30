import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDeleteAccount, useExportData } from '../lib/hooks';
import { useAuth } from '../auth/AuthProvider';
import { Button, ErrorText, Screen } from '../components/ui';
import { theme } from '../theme';

export function SettingsPage() {
  const navigate = useNavigate();
  const exportData = useExportData();
  const deleteAccount = useDeleteAccount();
  const { signOut } = useAuth();
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  const onExport = async () => {
    setError('');
    try {
      const data = await exportData.mutateAsync();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'vouch-my-data.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('Could not export your data.');
    }
  };

  const onDelete = async () => {
    setError('');
    try {
      await deleteAccount.mutateAsync();
      await signOut();
      navigate('/auth', { replace: true });
    } catch {
      setError('Could not delete your account.');
    }
  };

  return (
    <Screen title="Settings & privacy">
      <div
        style={{
          border: `1px solid ${theme.border}`,
          borderRadius: theme.radius,
          padding: 16,
          marginBottom: 16,
        }}
      >
        <h3 style={{ marginTop: 0 }}>Your data (DPDP)</h3>
        <p style={{ color: theme.muted, fontSize: 14 }}>Download everything we hold about you.</p>
        <Button variant="ghost" onClick={onExport} disabled={exportData.isPending}>
          {exportData.isPending ? 'Preparing…' : 'Export my data'}
        </Button>
      </div>

      <div style={{ border: `1px solid ${theme.coral}`, borderRadius: theme.radius, padding: 16 }}>
        <h3 style={{ marginTop: 0, color: theme.coral }}>Delete account</h3>
        <p style={{ color: theme.muted, fontSize: 14 }}>
          This removes your profile and photos and cannot be undone.
        </p>
        {confirming ? (
          <>
            <Button
              onClick={onDelete}
              disabled={deleteAccount.isPending}
              style={{ background: theme.coral }}
            >
              {deleteAccount.isPending ? 'Deleting…' : 'Yes, permanently delete'}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)} style={{ marginTop: 8 }}>
              Cancel
            </Button>
          </>
        ) : (
          <Button variant="ghost" onClick={() => setConfirming(true)}>
            Delete my account
          </Button>
        )}
      </div>

      <Button variant="ghost" onClick={() => navigate('/app')} style={{ marginTop: 16 }}>
        Back home
      </Button>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
