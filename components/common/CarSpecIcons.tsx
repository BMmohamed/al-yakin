import type { SVGProps } from "react";

/**
 * Crisp automotive engine block icon (replaces generic speedometer Gauge).
 */
export function EngineIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M7 10V8a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v1h2.5a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 17.5 17H16l-1.5 2h-6L7 17H5.5A1.5 1.5 0 0 1 4 15.5v-4A1.5 1.5 0 0 1 5.5 10H7Z" />
      <path d="M9 4h4" />
      <path d="M11 4v3" />
      <path d="M2 11v4" />
      <path d="M2 13h2" />
      <path d="M22 11v4" />
      <path d="M19 13h3" />
    </svg>
  );
}

/**
 * Crisp equestrian horse head silhouette icon for horsepower specs.
 */
export function HorseIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M6 20c.5-4 1.5-7 3-9.5L7.5 6.5 10 3l2.2 1.8c1.6-.4 3.4 0 4.8 1.2l3 2.8a1.5 1.5 0 0 1-.4 2.5l-2.3.8c-.9.3-1.8 0-2.4-.7l-.9-1c-.5 1.5-.3 3.2.5 4.8L16 20H6Z" />
      <circle cx="14" cy="7.5" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  );
}
