"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const KeyboardNavigator = () => {
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (event) => {
      // Leave browser shortcuts such as Cmd+P alone.
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) {
        return;
      }

      switch (event.key) {
        case "b":
          router.push("/blog");
          break;
        case "h":
          router.push("/");
          break;
        case "p":
          router.push("/projects");
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [router]);

  return null;
};

export default KeyboardNavigator;
