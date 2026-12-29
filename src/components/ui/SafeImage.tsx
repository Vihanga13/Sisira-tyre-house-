'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Disc } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'lazy' | 'eager';
  sizes?: string;
  priority?: boolean;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  loading = 'lazy',
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  priority = false,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#F4F4F4] text-[#9E9A9A] select-none ${className}`}
      >
        <Disc className="w-10 h-10 stroke-[1.5] text-[#292929]/40" />
        {fallbackLabel && (
          <span className="mt-2 text-xs font-medium text-[#292929]/60 px-3 text-center">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={800}
      height={600}
      sizes={sizes}
      priority={priority}
      loading={priority ? undefined : loading}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
