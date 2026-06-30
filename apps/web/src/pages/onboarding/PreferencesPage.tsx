import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gender } from '@vouch/shared';
import { useUpsertPreferences } from '../../lib/hooks';
import { ApiError } from '../../lib/api';
import { Button, ErrorText, Field, Input, Screen, Select } from '../../components/ui';

/** Step 4: matching preferences. Completing this finishes onboarding. */
export function PreferencesPage() {
  const navigate = useNavigate();
  const upsert = useUpsertPreferences();
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    ageMin: 25,
    ageMax: 35,
    distanceKm: 50,
    genderPref: Gender.MALE as Gender,
  });

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setError('');
    try {
      await upsert.mutateAsync(form);
      navigate('/verify', { replace: true });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong');
    }
  };

  return (
    <Screen title="Who you’d like to meet" subtitle="Step 4 of 4">
      <Field label="Interested in">
        <Select
          value={form.genderPref}
          onChange={(e) => set('genderPref', e.target.value as Gender)}
        >
          <option value={Gender.MALE}>Men</option>
          <option value={Gender.FEMALE}>Women</option>
        </Select>
      </Field>
      <div style={{ display: 'flex', gap: 12 }}>
        <Field label="Min age">
          <Input
            type="number"
            min={21}
            max={40}
            value={form.ageMin}
            onChange={(e) => set('ageMin', Number(e.target.value))}
          />
        </Field>
        <Field label="Max age">
          <Input
            type="number"
            min={21}
            max={40}
            value={form.ageMax}
            onChange={(e) => set('ageMax', Number(e.target.value))}
          />
        </Field>
      </div>
      <Field label={`Distance: ${form.distanceKm} km`}>
        <Input
          type="range"
          min={1}
          max={500}
          value={form.distanceKm}
          onChange={(e) => set('distanceKm', Number(e.target.value))}
        />
      </Field>
      <Button onClick={submit} disabled={upsert.isPending}>
        {upsert.isPending ? 'Finishing…' : 'Finish setup'}
      </Button>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
