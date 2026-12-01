import { useState } from 'react';

interface EmblemProps {
  className?: string;
}

/**
 * Recognizable Deen360 8-pointed Rub el Hizb / Khatam geometric brand mark
 * with an integrated subtle crescent aperture in the center.
 */
export function Deen360Emblem({ className = 'w-9 h-9' }: EmblemProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="10"
        y="10"
        width="28"
        height="28"
        rx="4"
        stroke="currentColor"
        strokeWidth="2.2"
        className="text-[#C89B3C] dark:text-[#DBB15B]"
      />
      <rect
        x="10"
        y="10"
        width="28"
        height="28"
        rx="4"
        transform="rotate(45 24 24)"
        stroke="currentColor"
        strokeWidth="2.2"
        className="text-[#046A4E] dark:text-[#10B981]"
      />
      <circle
        cx="24"
        cy="24"
        r="9.5"
        fill="currentColor"
        className="text-[#046A4E]/15 dark:text-[#10B981]/20"
      />
      <path
        d="M26.6 18.2A6.2 6.2 0 1 0 29.8 28.4 4.8 4.8 0 1 1 26.6 18.2Z"
        fill="currentColor"
        className="text-[#C89B3C] dark:text-[#E4BC66]"
      />
    </svg>
  );
}

/**
 * Delicate architectural Islamic geometric tessellation pattern for ceremonial hero cards.
 */
export function IslamicLatticePattern({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`pointer-events-none select-none ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      width="100%"
      height="100%"
      aria-hidden="true"
    >
      <defs>
        <pattern id="deen360-khatam-grid" width="48" height="48" patternUnits="userSpaceOnUse">
          <path
            d="M24 4L30 18L44 24L30 30L24 44L18 30L4 24L18 18Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.7"
          />
          <rect
            x="16"
            y="16"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.5"
            transform="rotate(45 24 24)"
          />
          <circle cx="24" cy="24" r="2" fill="currentColor" fillOpacity="0.4" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#deen360-khatam-grid)" />
    </svg>
  );
}

interface ResilientHeroImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackGradient?: string;
}

export function ResilientHeroImage({
  src,
  alt,
  className = '',
  fallbackGradient = 'from-[#034232] via-[#045B43] to-[#08241C]',
}: ResilientHeroImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`bg-gradient-to-br ${fallbackGradient} ${className}`}
        role="img"
        aria-label={alt}
      >
        <IslamicLatticePattern className="w-full h-full text-amber-200/15" />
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
}
