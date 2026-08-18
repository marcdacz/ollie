import type { PetState } from './pet';

interface OlliePetProps {
  state: PetState;
}

/**
 * Ollie's animation is intentionally made from separate SVG layers. The body leads,
 * then the tide, display, and eyes settle behind it, which gives the pet its liquid
 * weight without depending on a bitmap or expensive per-frame JavaScript.
 */
export function OlliePet({ state }: OlliePetProps) {
  return (
    <svg
      aria-hidden="true"
      className={`ollie-pet ollie-pet--${state}`}
      focusable="false"
      viewBox="0 0 256 224"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="ollie-body" x1="30" x2="222" y1="28" y2="210" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e2e6eb" />
          <stop offset="0.58" stopColor="#b7beca" />
          <stop offset="1" stopColor="#929baa" />
        </linearGradient>
        <linearGradient id="ollie-tide" x1="76" x2="202" y1="180" y2="88" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8893a4" stopOpacity="0.1" />
          <stop offset="0.66" stopColor="#697588" stopOpacity="0.74" />
          <stop offset="1" stopColor="#59667a" stopOpacity="0.92" />
        </linearGradient>
        <clipPath id="ollie-body-clip">
          <path d="M25 190C31 181 30 174 28 166 22 134 31 99 55 72 79 44 108 28 143 25c40-3 73 9 93 34 19 23 24 50 22 81-1 12 3 21 9 30 5 9-6 17-25 20-43 8-151 8-207 1-13-2-21-7-10-17Z" />
        </clipPath>
      </defs>

      <g className="ollie-pet__body">
        <path
          className="ollie-pet__outline"
          d="M25 190C31 181 30 174 28 166 22 134 31 99 55 72 79 44 108 28 143 25c40-3 73 9 93 34 19 23 24 50 22 81-1 12 3 21 9 30 5 9-6 17-25 20-43 8-151 8-207 1-13-2-21-7-10-17Z"
        />
        <path
          className="ollie-pet__body-fill"
          d="M25 190C31 181 30 174 28 166 22 134 31 99 55 72 79 44 108 28 143 25c40-3 73 9 93 34 19 23 24 50 22 81-1 12 3 21 9 30 5 9-6 17-25 20-43 8-151 8-207 1-13-2-21-7-10-17Z"
        />
      </g>

      <g clipPath="url(#ollie-body-clip)">
        <g className="ollie-pet__tide">
          <path
            d="M18 193c28 6 69 8 124 8 49 0 92-3 116-13v37H18Z"
            fill="#7c8798"
            opacity="0.34"
          />
          <path
            d="M38 177c33 4 60-7 85-30 21-19 43-38 78-44 27-4 45-18 57-35v137H18v-18c5-7 11-10 20-10Z"
            fill="url(#ollie-tide)"
          />
          <path
            className="ollie-pet__tide-line"
            d="M38 177c33 4 60-7 85-30 21-19 43-38 78-44 27-4 45-18 57-35"
          />
        </g>
      </g>

      <g className="ollie-pet__display" data-testid="pet-display">
        <rect className="ollie-pet__display-shell" height="54" rx="27" width="126" x="67" y="109" />
        <rect className="ollie-pet__display-screen" height="45" rx="22.5" width="117" x="71.5" y="113.5" />
        <g className="ollie-pet__eyes">
          <ellipse className="ollie-pet__eye ollie-pet__eye--left" cx="109" cy="136" rx="11" ry="16" />
          <ellipse className="ollie-pet__eye ollie-pet__eye--right" cx="153" cy="136" rx="11" ry="16" />
          <ellipse className="ollie-pet__eye-glint" cx="105" cy="131" rx="3" ry="4" />
          <ellipse className="ollie-pet__eye-glint" cx="149" cy="131" rx="3" ry="4" />
        </g>
      </g>
      <ellipse className="ollie-pet__crest-glint" cx="207" cy="68" rx="8" ry="13" transform="rotate(-42 207 68)" />
      <path className="ollie-pet__base-shine" d="M32 191c42 11 156 12 206-1" />
    </svg>
  );
}
