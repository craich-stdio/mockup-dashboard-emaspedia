import { useState } from 'react';
import { Gem } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F4EBD7] via-[#F9F6F0] to-[#EAE5DC] text-zinc-600 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Gem className="w-7 h-7 text-[#966A1E] mb-2 stroke-[1.5]" />
        <span className="text-xs font-medium text-zinc-700 line-clamp-2 max-w-[180px]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
