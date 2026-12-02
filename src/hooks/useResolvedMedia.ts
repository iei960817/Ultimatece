import { useEffect, useState } from 'react';
import { useAtelier } from '../context/AtelierContext';
import type { MediaRef } from '../types/atelier';

export function getSyncMediaUrl(ref: MediaRef): string {
  if (!ref) {
    return '';
  }
  if (ref.startsWith('preset:')) {
    const rawPath = ref.slice('preset:'.length);
    const base = import.meta.env.BASE_URL || '/';
    const normBase = base.endsWith('/') ? base.slice(0, -1) : base;
    return `${normBase}${rawPath.startsWith('/') ? rawPath : `/${rawPath}`}`;
  }
  if (ref.startsWith('idb:')) {
    return '';
  }
  return ref;
}

export function useResolvedMedia(ref: MediaRef): string {
  const { resolveMediaUrl, releaseMediaUrl } = useAtelier();
  const [url, setUrl] = useState<string>(() => getSyncMediaUrl(ref));

  useEffect(() => {
    const syncUrl = getSyncMediaUrl(ref);
    if (!ref || !ref.startsWith('idb:')) {
      setUrl(syncUrl);
      return;
    }

    let cancelled = false;
    setUrl('');

    resolveMediaUrl(ref)
      .then((resolved) => {
        if (!cancelled) {
          setUrl(resolved);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUrl('');
        }
      });

    return () => {
      cancelled = true;
      releaseMediaUrl(ref);
    };
  }, [ref, resolveMediaUrl, releaseMediaUrl]);

  return url;
}
