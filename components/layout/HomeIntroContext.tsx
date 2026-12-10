"use client";

import { createContext, ReactNode, useCallback, useContext, useState } from "react";
import { usePathname } from "next/navigation";

type HomeIntroState = {
  /** True while the home intro video is hiding the site chrome (navbar). */
  chromeHidden: boolean;
  /** Called by the hero video once the chrome should fade in. Idempotent. */
  revealChrome: () => void;
};

const HomeIntroContext = createContext<HomeIntroState>({
  chromeHidden: false,
  revealChrome: () => {},
});

/**
 * Hides the navbar only on a hard load of the home page, until HeroVideo
 * reveals it. Initial state is derived from the pathname, so the server and
 * client render the same markup; every other route renders the navbar normally.
 */
export function HomeIntroProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [introPending, setIntroPending] = useState(() => pathname === "/");
  const revealChrome = useCallback(() => setIntroPending(false), []);

  return (
    <HomeIntroContext.Provider
      value={{ chromeHidden: introPending && pathname === "/", revealChrome }}
    >
      {children}
    </HomeIntroContext.Provider>
  );
}

export function useHomeIntro() {
  return useContext(HomeIntroContext);
}
