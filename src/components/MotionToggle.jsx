"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { getMotion, subscribeMotion, toggleMotion } from "@/lib/motion";

// Only the home page has drawings. Both icons render; globals.css shows the
// one matching data-motion.
export default function MotionToggle() {
  const motion = useSyncExternalStore(subscribeMotion, getMotion, () => "on");
  if (usePathname() !== "/") return null;

  const label = motion === "off" ? "Play animations" : "Pause animations";
  return (
    <button
      type="button"
      className="toggle motion-toggle"
      onClick={toggleMotion}
      title={label}
      aria-label={label}
    >
      <svg data-icon="pause" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8.5 5v14M15.5 5v14" />
      </svg>
      <svg data-icon="play" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7.5 5l11 7l-11 7z" />
      </svg>
    </button>
  );
}
