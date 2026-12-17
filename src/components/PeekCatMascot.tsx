import React from 'react';

interface PeekCatMascotProps {
  /** Unique gradient id prefix so multiple mascots never clash */
  idPrefix: string;
  /** Hide immediately when the field already has text */
  isFilled: boolean;
  /** Stagger delay in seconds so only one mascot peeks at a time */
  staggerDelaySec?: number;
}

/**
 * Tiny 28x24 glossy 3D-shaded pearl-cream & gold mini cat-buddy mascot.
 * Head peeks cleanly from behind the input's top border (z-[5]); paws rest & tap
 * in front of the top border edge (z-20) without blocking pointer input.
 */
export const PeekCatMascot: React.FC<PeekCatMascotProps> = ({
  idPrefix,
  isFilled,
  staggerDelaySec = 0,
}) => {
  if (isFilled) return null;

  const animDelay = `${staggerDelaySec}s`;

  return (
    <>
      {/* Layer 1: Head + Gold Ears behind the input border (z-[5]) */}
      <div
        aria-hidden="true"
        data-cat-mascot={idPrefix}
        className="cat-mascot-layer pointer-events-none select-none absolute right-2.5 -top-[18px] z-[5] w-[28px] h-[24px]"
      >
        <div
          className="cat-mascot-head w-[28px] h-[24px]"
          style={{ animationDelay: animDelay }}
        >
          <svg
            width="28"
            height="24"
            viewBox="0 0 28 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="block overflow-visible drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]"
          >
            <defs>
              <radialGradient id={`${idPrefix}-fur`} cx="40%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#fffdf7" />
                <stop offset="62%" stopColor="#f5e6cf" />
                <stop offset="100%" stopColor="#d8b990" />
              </radialGradient>
              <linearGradient id={`${idPrefix}-ear`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="55%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>

            {/* Left & Right Gold Ears */}
            <path
              d="M4 10 L5.8 1.8 C6 1.1 6.9 1.0 7.4 1.6 L11.5 6.8 Z"
              fill={`url(#${idPrefix}-ear)`}
              stroke="#92400e"
              strokeWidth="0.6"
              strokeLinejoin="round"
            />
            <path d="M6 8.2 L6.8 3.6 L9.8 7 Z" fill="#fda4af" opacity="0.85" />

            <path
              d="M24 10 L22.2 1.8 C22 1.1 21.1 1.0 20.6 1.6 L16.5 6.8 Z"
              fill={`url(#${idPrefix}-ear)`}
              stroke="#92400e"
              strokeWidth="0.6"
              strokeLinejoin="round"
            />
            <path d="M22 8.2 L21.2 3.6 L18.2 7 Z" fill="#fda4af" opacity="0.85" />

            {/* Soft 3D Pearl-Cream Head */}
            <ellipse
              cx="14"
              cy="14.5"
              rx="10.5"
              ry="8.4"
              fill={`url(#${idPrefix}-fur)`}
              stroke="#c9a578"
              strokeWidth="0.6"
            />
            {/* Forehead Gloss Highlight */}
            <ellipse cx="12.2" cy="9.4" rx="4.2" ry="1.6" fill="#ffffff" opacity="0.55" />

            {/* Rosy Cheeks */}
            <ellipse cx="7.4" cy="15.8" rx="2" ry="1.1" fill="#fb7185" opacity="0.55" />
            <ellipse cx="20.6" cy="15.8" rx="2" ry="1.1" fill="#fb7185" opacity="0.55" />

            {/* Glossy Dark Eyes (blink & look down into field) */}
            <g className="cat-mascot-eyes" style={{ animationDelay: animDelay }}>
              <circle cx="9.8" cy="13.4" r="1.75" fill="#18181b" />
              <circle cx="9.2" cy="12.7" r="0.62" fill="#ffffff" />
              <circle cx="10.3" cy="13.9" r="0.28" fill="#ffffff" opacity="0.8" />

              <circle cx="18.2" cy="13.4" r="1.75" fill="#18181b" />
              <circle cx="17.6" cy="12.7" r="0.62" fill="#ffffff" />
              <circle cx="18.7" cy="13.9" r="0.28" fill="#ffffff" opacity="0.8" />
            </g>

            {/* Cute Nose & Smile */}
            <path d="M13.2 15.2 L14.8 15.2 L14 16.1 Z" fill="#f43f5e" />
            <path
              d="M12.4 16.8 Q13.2 17.5 14 16.6 Q14.8 17.5 15.6 16.8"
              stroke="#78350f"
              strokeWidth="0.7"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </div>
      </div>

      {/* Layer 2: Tiny Front Paws ON and pointing over the top border edge (z-20) */}
      <div
        aria-hidden="true"
        data-cat-paws={idPrefix}
        className="cat-mascot-layer pointer-events-none select-none absolute right-2.5 -top-[4px] z-20 w-[28px] h-[14px]"
      >
        <svg
          width="28"
          height="14"
          viewBox="0 0 28 14"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="block overflow-visible drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
        >
          {/* Left Paw resting right ON the input top border */}
          <g className="cat-mascot-rest-paw" style={{ animationDelay: animDelay }}>
            <ellipse
              cx="7.5"
              cy="4.2"
              rx="3"
              ry="2.1"
              fill="#fff7ea"
              stroke="#d6b489"
              strokeWidth="0.6"
            />
            <circle cx="6.6" cy="4.2" r="0.45" fill="#fda4af" />
            <circle cx="7.6" cy="4.5" r="0.45" fill="#fda4af" />
            <circle cx="8.5" cy="4.2" r="0.45" fill="#fda4af" />
          </g>

          {/* Right Paw pointing straight downward into the field twice */}
          <g className="cat-mascot-point-paw" style={{ animationDelay: animDelay }}>
            <rect
              x="17.8"
              y="1.2"
              width="4.4"
              height="6.4"
              rx="2.2"
              fill="#fff7ea"
              stroke="#d6b489"
              strokeWidth="0.6"
            />
            <circle cx="20" cy="5.7" r="0.8" fill="#fda4af" />
            <path d="M20 7.6 L20 9.6" stroke="#f59e0b" strokeWidth="1" strokeLinecap="round" />
          </g>
        </svg>
      </div>
    </>
  );
};
