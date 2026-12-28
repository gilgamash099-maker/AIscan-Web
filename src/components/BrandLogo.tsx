import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="#14181C" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        {/* Scanner corner brackets */}
        <path d="M8 12V9.5C8 8.67 8.67 8 9.5 8H12" stroke="#22E56B" strokeWidth="2" strokeLinecap="round" />
        <path d="M20 8H22.5C23.33 8 24 8.67 24 9.5V12" stroke="#22E56B" strokeWidth="2" strokeLinecap="round" />
        <path d="M24 20V22.5C24 23.33 23.33 24 22.5 24H20" stroke="#22E56B" strokeWidth="2" strokeLinecap="round" />
        <path d="M12 24H9.5C8.67 24 8 23.33 8 22.5V20" stroke="#22E56B" strokeWidth="2" strokeLinecap="round" />
        {/* Barcode bars */}
        <rect x="11" y="12" width="1.6" height="8" rx="0.6" fill="#F5F7FA" />
        <rect x="14.2" y="12" width="1" height="8" rx="0.5" fill="#F5F7FA" />
        <rect x="16.8" y="12" width="2.2" height="8" rx="0.6" fill="#F5F7FA" />
        <rect x="20.4" y="12" width="1" height="8" rx="0.5" fill="#F5F7FA" />
        {/* Scan beam */}
        <line x1="7" y1="16" x2="25" y2="16" stroke="#22E56B" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      {!compact && (
        <span className="font-display text-[17px] font-bold tracking-tight text-[#F5F7FA]">
          Scan2Sell <span className="text-[#22E56B]">AI</span>
        </span>
      )}
    </div>
  );
};
