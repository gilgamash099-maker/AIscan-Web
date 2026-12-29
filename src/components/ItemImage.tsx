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
      <div className="w-full h-full bg-[#F3F4F6] flex flex-col items-center justify-center p-4 text-center">
        <Package className="w-5 h-5 text-[#9CA3AF] mb-1" strokeWidth={1.6} />
        {fallbackLabel && (
          <span className="text-[11px] font-mono text-[#6B7280] line-clamp-2 max-w-[140px]">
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
