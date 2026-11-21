'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { t } from '@/core/copy';
import { api, ApiFailure } from '@/lib/v2/api';
import { FeedbackButton } from '../feedback-button';
import { Button } from '../ui';

const Map = dynamic(() => import('./location-picker-map').then((m) => m.LocationPickerMap), { ssr: false, loading: () => <div className="skeleton h-full w-full rounded-none" /> });

/**
 * Pick the business location: tap the map, drag the pin, or use the device location; then save.
 * Saving sets the business's lat/lng, which puts it on Near me.
 */
export function LocationPicker({ initial, onSaved }: { initial: { lat: number; lng: number } | null; onSaved?: () => void }) {
  const [pin, setPin] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const dirty = pin && (!initial || pin.lat !== initial.lat || pin.lng !== initial.lng);

  function locate() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPin({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative h-72 overflow-hidden rounded-3xl shadow-[0_0_0_1px_var(--hairline)]">
        <Map value={pin} onChange={setPin} />
        {!pin && <p className="glass glass-bar pointer-events-none absolute inset-x-4 top-4 z-10 rounded-2xl px-4 py-2.5 text-center text-[15px] font-semibold">{t('verify.tapMap')}</p>}
      </div>
      {error && <p role="alert" className="text-[15px] font-semibold text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button tone="secondary" onClick={locate} disabled={locating}>
          <LocateFixed aria-hidden className="size-[18px]" />
          {t('verify.useMyLocation')}
        </Button>
        <FeedbackButton
          disabled={!dirty}
          doneLabel={t('verify.pinSaved')}
          onAction={async () => {
            if (!pin) return false;
            setError(null);
            try {
              await api('/pro/business', { method: 'PATCH', body: { lat: Number(pin.lat.toFixed(6)), lng: Number(pin.lng.toFixed(6)) } });
              onSaved?.();
              return true;
            } catch (e) {
              setError((e as ApiFailure).message);
              return false;
            }
          }}
        >
          {t('verify.savePin')}
        </FeedbackButton>
      </div>
    </div>
  );
}
