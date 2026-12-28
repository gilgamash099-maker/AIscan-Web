import React, { useState } from 'react';
import { Package } from 'lucide-react';

interface ItemImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const ItemImage: React.FC<ItemImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  const isValidSrc =
    Boolean(src) &&
    (src!.startsWith('/') ||
      src!.startsWith('data:image/') ||
      src!.startsWith('https://') ||
      src!.startsWith('http://'));

  if (!isValidSrc || failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#171B21] via-[#12151A] to-[#0E1115] flex flex-col items-center justify-center p-4 text-center">
        <Package className="w-6 h-6 text-[#6E7685] mb-1.5" strokeWidth={1.6} />
        {fallbackLabel && (
          <span className="text-[11px] text-[#8F98A8] line-clamp-2 max-w-[140px]">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
