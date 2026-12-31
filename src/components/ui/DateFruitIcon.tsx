import React from "react";

/** Small date fruit (khajur) mark used on the Dates nav pill. */
export function DateFruitIcon({ className }: { className?: string }) {
  const uid = React.useId().replace(/:/g, "");
  const a = `anf-date-a-${uid}`;
  const b = `anf-date-b-${uid}`;
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={a} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#B8692A" />
          <stop offset="1" stopColor="#5A2A0C" />
        </linearGradient>
        <linearGradient id={b} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#D08A3C" />
          <stop offset="1" stopColor="#7A3A12" />
        </linearGradient>
      </defs>
      <ellipse cx="12.5" cy="18" rx="6" ry="9.5" transform="rotate(-24 12.5 18)" fill={`url(#${a})`} />
      <ellipse cx="20" cy="17" rx="6" ry="9.5" transform="rotate(18 20 17)" fill={`url(#${b})`} />
      <ellipse cx="18.2" cy="12.5" rx="1.6" ry="3.6" transform="rotate(18 18.2 12.5)" fill="#fff" opacity=".35" />
      <path d="M16.5 7.2c.6-2.2 2.2-3.6 4.4-4.1-.4 2.1-1.9 3.7-4.4 4.1z" fill="#3F7D3A" />
      <path d="M16.2 8.2c-.3-1.5-.2-2.6.4-3.6" stroke="#6B4A1F" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}
