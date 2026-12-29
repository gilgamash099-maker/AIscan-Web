import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <div className="w-6 h-6 rounded-[6px] bg-[#111827] text-white flex items-center justify-center font-mono text-[10px] font-bold tracking-tight shrink-0">
        S2S
      </div>
      {!compact && (
        <span className="font-display text-[14.5px] font-semibold tracking-[-0.02em] text-[#111827]">
          Scan2Sell <span className="text-[#16A34A]">AI</span>
        </span>
      )}
    </div>
  );
};
