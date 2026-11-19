import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { getMediaBlob } from '../../services/mediaDb';

export function useResolvedMediaUrl(ref?: string): string | null {
  const [url, setUrl] = useState<string | null>(() => {
    if (!ref) return null;
    if (!ref.startsWith('idb://')) return ref;
    return null;
  });

  useEffect(() => {
    if (!ref) {
      setUrl(null);
      return;
    }
    if (!ref.startsWith('idb://')) {
      setUrl(ref);
      return;
    }

    let active = true;
    let objectUrl: string | null = null;

    getMediaBlob(ref).then((blob) => {
      if (!active || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [ref]);

  return url;
}

interface MediaImageProps {
  srcRef?: string;
  alt: string;
  className?: string;
}

export function MediaImage({
  srcRef,
  alt,
  className = 'h-full w-full object-cover',
}: MediaImageProps) {
  const resolvedUrl = useResolvedMediaUrl(srcRef);
  const [failed, setFailed] = useState(false);

  if (!resolvedUrl || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 p-4 text-center text-slate-400 dark:bg-slate-800">
        <BookOpen className="h-7 w-7 opacity-70" />
        <span className="mt-2 line-clamp-1 text-xs font-medium">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
