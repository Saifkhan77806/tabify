import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Tabify logo: the same artwork as the favicon (app/icon.svg), inline so it
 * stays sharp at any size. Unique gradient/clip ids per instance.
 */
export function Logo({
  className,
  title = "Tabify",
  ...props
}: React.SVGProps<SVGSVGElement> & { title?: string }) {
  const id = React.useId().replace(/:/g, "");
  const tile = `logo-tile-${id}`;
  const sheet = `logo-sheet-${id}`;

  return (
    <svg
      viewBox="0 0 32 32"
      role="img"
      aria-label={title}
      className={cn("size-10 shrink-0", className)}
      {...props}
    >
      <title>{title}</title>
      <defs>
        <linearGradient id={tile} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#10b981" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
        <clipPath id={sheet}>
          <rect x="6" y="8" width="20" height="18" rx="2.5" />
        </clipPath>
      </defs>
      <rect width="32" height="32" rx="7" fill={`url(#${tile})`} />
      <g clipPath={`url(#${sheet})`}>
        <rect x="6" y="8" width="20" height="18" fill="#ffffff" />
        <rect x="6" y="8" width="20" height="6" fill="#6ee7b7" />
        <g fill="#059669">
          <rect x="6" y="18" width="20" height="2" />
          <rect x="6" y="22" width="20" height="2" />
          <rect x="12" y="14" width="2" height="12" />
        </g>
      </g>
    </svg>
  );
}
