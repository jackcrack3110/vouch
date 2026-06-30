import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gender, Intent } from '@vouch/shared';
import { useUpsertProfile } from '../../lib/hooks';
import { ApiError } from '../../lib/api';
import { Button, ErrorText, Field, Input, Screen, Select, TextArea } from '../../components/ui';

/** Step 2: core profile (name, DOB, gender, intent, optional bio/filters). */
export function ProfilePage() {
  const navigate = useNavigate();
  const upsert = useUpsertProfile();
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    displayName: '',
    dob: '',
    gender: Gender.FEMALE as Gender,
    intent: Intent.DATING as Intent,
    bio: '',
    city: '',
  });

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setError('');
    try {
      await upsert.mutateAsync({
        displayName: form.displayName,
        dob: form.dob,
        gender: form.gender,
        intent: form.intent,
        bio: form.bio || undefined,
        city: form.city || undefined,
      });
      navigate('/onboarding/photos');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong');
    }
  };

  return (
    <Screen title="About you" subtitle="Step 1 of 4">
      <Field label="Display name">
        <Input value={form.displayName} onChange={(e) => set('displayName', e.target.value)} />
      </Field>
      <Field label="Date of birth (must be 21–40)">
        <Input type="date" value={form.dob} onChange={(e) => set('dob', e.target.value)} />
      </Field>
      <Field label="Gender">
        <Select value={form.gender} onChange={(e) => set('gender', e.target.value as Gender)}>
          <option value={Gender.FEMALE}>Female</option>
          <option value={Gender.MALE}>Male</option>
        </Select>
      </Field>
      <Field label="What are you looking for?">
        <Select value={form.intent} onChange={(e) => set('intent', e.target.value as Intent)}>
          <option value={Intent.DATING}>Dating</option>
          <option value={Intent.RELATIONSHIP}>A relationship</option>
          <option value={Intent.MARRIAGE}>Marriage</option>
        </Select>
      </Field>
      <Field label="City (optional)">
        <Input value={form.city} onChange={(e) => set('city', e.target.value)} />
      </Field>
      <Field label="About you (optional)">
        <TextArea
          value={form.bio}
          maxLength={500}
          onChange={(e) => set('bio', e.target.value)}
          placeholder="A little about yourself…"
        />
      </Field>
      <Button onClick={submit} disabled={upsert.isPending || !form.displayName || !form.dob}>
        {upsert.isPending ? 'Saving…' : 'Continue'}
      </Button>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
