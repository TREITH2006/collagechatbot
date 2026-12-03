import type { SVGProps } from "react";

/**
 * College Info mark — navy disc, twin blue rings, white "ci" with a blue dot,
 * signal bars and the COLLEGE INFO wordmark.
 */
export function Logo({
  size = 40,
  className,
  ...rest
}: { size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="College Info"
      {...rest}
    >
      <circle
        cx="50"
        cy="50"
        r="48"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="1"
        opacity="0.45"
      />
      <circle
        cx="50"
        cy="50"
        r="44.5"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="1.7"
      />
      <circle cx="50" cy="50" r="40" fill="#16233F" />

      {/* signal bars */}
      <rect x="33.6" y="24.6" width="2.6" height="6.4" rx="1.3" fill="var(--color-accent)" />
      <rect x="38.3" y="21.6" width="2.6" height="9.4" rx="1.3" fill="var(--color-accent)" />
      <rect x="43" y="18.6" width="2.6" height="12.4" rx="1.3" fill="var(--color-accent)" />

      {/* c */}
      <path
        d="M 50.75 46.96 A 10.5 10.5 0 1 0 50.75 63.04"
        fill="none"
        stroke="#ffffff"
        strokeWidth="6.6"
        strokeLinecap="round"
      />
      {/* i stem + dot */}
      <rect x="59.6" y="47.5" width="6.4" height="15.3" rx="3.2" fill="#ffffff" />
      <circle cx="62.8" cy="40.2" r="3.4" fill="var(--color-accent)" />

      {/* wordmark */}
      <text
        x="50"
        y="73.6"
        textAnchor="middle"
        fontSize="4.1"
        letterSpacing="0.55"
        fill="var(--color-accent)"
        fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
        fontWeight="600"
      >
        COLLEGE INFO
      </text>
      <line
        x1="39"
        y1="76.3"
        x2="61"
        y2="76.3"
        stroke="var(--color-accent)"
        strokeWidth="0.7"
        opacity="0.85"
      />
    </svg>
  );
}

/** Logo with a rotating ring — used for page and chat loading states. */
export function LogoLoader({
  label = "Loading…",
  size = 56,
}: {
  label?: string;
  size?: number;
}) {
  return (
    <div className="flex flex-col items-center gap-4">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          className="absolute inset-0 animate-spin-slow"
          viewBox="0 0 100 100"
          width={size}
          height={size}
          aria-hidden
        >
          <circle
            cx="50"
            cy="50"
            r="49"
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="58 250"
            opacity="0.9"
          />
        </svg>
        <Logo size={Math.round(size * 0.8)} />
      </div>
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}
