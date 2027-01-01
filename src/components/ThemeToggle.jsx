"use client";

import { useSyncExternalStore } from "react";
import { cycleTheme, getTheme, subscribeTheme } from "@/lib/theme";

// All three icons render; globals.css shows the one matching data-theme, so
// the right icon is there on first paint.
export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "system");

  return (
    <button
      type="button"
      className="toggle theme-toggle"
      onClick={cycleTheme}
      title={`Theme: ${theme}`}
      aria-label={`Theme: ${theme}. Change theme`}
    >
      <svg data-icon="system" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="4" width="18" height="12" rx="1.5" />
        <path d="M8 20h8M12 16v4" />
      </svg>
      <svg data-icon="light" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg data-icon="dark" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
      </svg>
    </button>
  );
}
