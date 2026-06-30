import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useReplacePrompts, type PromptInput } from '../../lib/hooks';
import { ApiError } from '../../lib/api';
import { Button, ErrorText, Field, Screen, Select, TextArea } from '../../components/ui';

// MVP prompt catalog (self-expression only — never about another person).
const PROMPT_OPTIONS = [
  { key: 'ideal_sunday', label: 'My ideal Sunday looks like…' },
  { key: 'green_flag', label: 'A green flag I look for…' },
  { key: 'two_truths', label: 'Two truths and a lie…' },
  { key: 'looking_for', label: 'What I’m genuinely looking for…' },
  { key: 'best_at', label: 'I’m unreasonably good at…' },
] as const;

interface Slot {
  promptKey: string;
  answer: string;
}

/** Step 3: Hinge-style prompts. At least one required to complete profile. */
export function PromptsPage() {
  const navigate = useNavigate();
  const replace = useReplacePrompts();
  const [error, setError] = useState('');
  const [slots, setSlots] = useState<Slot[]>([
    { promptKey: PROMPT_OPTIONS[0].key, answer: '' },
    { promptKey: PROMPT_OPTIONS[1].key, answer: '' },
    { promptKey: PROMPT_OPTIONS[2].key, answer: '' },
  ]);

  const update = (i: number, patch: Partial<Slot>) =>
    setSlots((s) => s.map((slot, idx) => (idx === i ? { ...slot, ...patch } : slot)));

  const submit = async () => {
    setError('');
    const filled: PromptInput[] = slots
      .filter((s) => s.answer.trim().length > 0)
      .map((s, position) => ({ promptKey: s.promptKey, answer: s.answer.trim(), position }));

    if (filled.length === 0) {
      setError('Please answer at least one prompt.');
      return;
    }
    try {
      await replace.mutateAsync(filled);
      navigate('/onboarding/preferences');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong');
    }
  };

  return (
    <Screen title="Your prompts" subtitle="Step 3 of 4 — answer at least one">
      {slots.map((slot, i) => (
        <div key={i} style={{ marginBottom: 20 }}>
          <Field label={`Prompt ${i + 1}`}>
            <Select
              value={slot.promptKey}
              onChange={(e) => update(i, { promptKey: e.target.value })}
            >
              {PROMPT_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </Select>
          </Field>
          <TextArea
            value={slot.answer}
            maxLength={300}
            placeholder="Your answer…"
            onChange={(e) => update(i, { answer: e.target.value })}
          />
        </div>
      ))}
      <Button onClick={submit} disabled={replace.isPending}>
        {replace.isPending ? 'Saving…' : 'Continue'}
      </Button>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
