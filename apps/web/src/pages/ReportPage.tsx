import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ReportCategory } from '@vouch/shared';
import { useBlockUser, useReportUser } from '../lib/hooks';
import { Button, ErrorText, Field, Screen, Select } from '../components/ui';
import { theme } from '../theme';

const LABELS: Record<string, string> = {
  HARASSMENT: 'Harassment',
  ABUSE: 'Abusive behaviour',
  FRAUD_SCAM: 'Fraud or scam',
  CATFISH_FAKE: 'Fake / catfish profile',
  INAPPROPRIATE_CONTENT: 'Inappropriate content',
  OTHER: 'Something else',
};

export function ReportPage() {
  const { userId = '' } = useParams();
  const navigate = useNavigate();
  const report = useReportUser();
  const block = useBlockUser();
  const [category, setCategory] = useState<string>(ReportCategory.HARASSMENT);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    try {
      await report.mutateAsync({ subjectId: userId, category });
      setDone('Thanks — our team will review this. Reports are confidential.');
    } catch {
      setError('Could not submit the report.');
    }
  };

  const blockUser = async () => {
    setError('');
    try {
      await block.mutateAsync(userId);
      navigate('/app/matches', { replace: true });
    } catch {
      setError('Could not block this user.');
    }
  };

  if (done) {
    return (
      <Screen title="Report received">
        <p style={{ color: theme.muted }}>{done}</p>
        <Button onClick={() => navigate(-1)}>Done</Button>
      </Screen>
    );
  }

  return (
    <Screen title="Report or block" subtitle="Reports are private and human-reviewed.">
      <Field label="What happened?">
        <Select value={category} onChange={(e) => setCategory(e.target.value)}>
          {Object.values(ReportCategory).map((c) => (
            <option key={c} value={c}>
              {LABELS[c] ?? c}
            </option>
          ))}
        </Select>
      </Field>
      <Button onClick={submit} disabled={report.isPending}>
        {report.isPending ? 'Submitting…' : 'Submit report'}
      </Button>
      <Button
        variant="ghost"
        onClick={blockUser}
        disabled={block.isPending}
        style={{ marginTop: 8 }}
      >
        Block this user
      </Button>
      <Button variant="ghost" onClick={() => navigate(-1)} style={{ marginTop: 4 }}>
        Cancel
      </Button>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
