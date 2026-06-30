import { useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePhotos, useAddPhoto } from '../../lib/hooks';
import { uploadFile } from '../../lib/upload';
import { Button, ErrorText, Screen } from '../../components/ui';
import { theme } from '../../theme';

const MAX_PHOTOS = 6;

/** Onboarding: upload at least one photo (direct-to-R2 via presigned PUT). */
export function PhotosPage() {
  const navigate = useNavigate();
  const { data: photos = [] } = usePhotos();
  const addPhoto = useAddPhoto();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const { publicUrl } = await uploadFile(file, 'photo');
      await addPhoto.mutateAsync({ url: publicUrl ?? '', position: photos.length });
    } catch {
      setError('Upload failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Add your photos" subtitle="Step 2 of 4 — at least one to continue">
      <div
        style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 16 }}
      >
        {photos.map((p) => (
          <img
            key={p.id}
            src={p.url}
            alt=""
            style={{
              width: '100%',
              aspectRatio: '3 / 4',
              objectFit: 'cover',
              borderRadius: theme.radius,
            }}
          />
        ))}
        {photos.length < MAX_PHOTOS && (
          <label
            style={{
              display: 'grid',
              placeItems: 'center',
              aspectRatio: '3 / 4',
              border: `2px dashed ${theme.border}`,
              borderRadius: theme.radius,
              cursor: 'pointer',
              color: theme.muted,
              fontSize: 28,
            }}
          >
            {busy ? '…' : '+'}
            <input type="file" accept="image/*" onChange={onPick} hidden disabled={busy} />
          </label>
        )}
      </div>
      <Button onClick={() => navigate('/onboarding/prompts')} disabled={photos.length === 0}>
        Continue
      </Button>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
