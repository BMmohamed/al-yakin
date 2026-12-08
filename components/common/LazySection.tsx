"use client";

import { ReactNode, useEffect, useRef, useState } from "react";

interface LazySectionProps {
  children: ReactNode;
  minHeight?: number;
}

/**
 * Progressively mounts below-the-fold sections only when the user scrolls near them,
 * keeping initial page load fast while avoiding layout jumps.
 */
export function LazySection({ children, minHeight = 280 }: LazySectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldMount, setShouldMount] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof IntersectionObserver === "undefined"
  );

  useEffect(() => {
    if (shouldMount) return;
    const node = containerRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMount(true);
          observer.disconnect();
        }
      },
      { rootMargin: "350px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldMount]);

  if (shouldMount) {
    return <>{children}</>;
  }

  return (
    <div
      ref={containerRef}
      style={{ minHeight }}
      aria-hidden="true"
      className="w-full"
    />
  );
}
