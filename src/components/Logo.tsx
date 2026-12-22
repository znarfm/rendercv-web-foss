import React from "react";

interface LogoProps {
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 256 256"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M 62 22 H 164 L 214 72 V 214 A 20 20 0 0 1 194 234 H 62 A 20 20 0 0 1 42 214 V 42 A 20 20 0 0 1 62 22 Z"
      stroke="currentColor"
      strokeWidth="12"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M 164 22 V 60 A 12 12 0 0 0 176 72 H 214"
      stroke="currentColor"
      strokeWidth="12"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <g
      transform="translate(58, 76) scale(0.14)"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        strokeWidth="68"
        d="M 390 792 C 185 775 85 655 85 505 C 85 320 250 185 475 178 C 510 130 555 88 578 88 C 592 88 582 142 566 180 C 610 150 652 145 665 156 C 676 165 666 192 652 212 C 815 258 915 368 915 505 C 915 655 815 775 610 792"
      />
      <path
        strokeWidth="68"
        d="M 505 636 C 415 636 370 672 370 725 C 370 795 455 910 505 910 C 555 910 640 795 640 725 C 640 672 595 636 505 636 Z"
      />
      <circle cx="400" cy="562" r="14" strokeWidth="52" />
      <circle cx="600" cy="562" r="14" strokeWidth="52" />
      <line x1="463" y1="704" x2="473" y2="730" strokeWidth="46" />
      <line x1="546" y1="704" x2="536" y2="730" strokeWidth="46" />
    </g>
  </svg>
);
