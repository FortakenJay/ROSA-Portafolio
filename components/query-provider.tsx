"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { keyForPath } from "@/lib/page-cache";

export type PagePreview = { pathname: string; data: unknown };

const PreviewContext = createContext<PagePreview | null>(null);

let browserClient: QueryClient | undefined;

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        gcTime: Number.POSITIVE_INFINITY,
        retry: false,
        refetchOnWindowFocus: false,
      },
    },
  });
}

function getQueryClient() {
  if (typeof window === "undefined") return makeClient();
  browserClient ??= makeClient();
  return browserClient;
}

export function usePagePreview() {
  return useContext(PreviewContext);
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(getQueryClient);
  const pathname = usePathname();
  const [preview, setPreview] = useState<PagePreview | null>(null);
  const [trackedPath, setTrackedPath] = useState(pathname);

  if (pathname !== trackedPath) {
    setTrackedPath(pathname);
    setPreview(null);
  }

  // A preview is cleared when the address changes, but not every way of leaving and coming back changes it.
  // When a tap ends in a full page load (the in-app fetch failed, or the tab is older than the deploy), Safari
  // and Chrome freeze this page in the back-forward cache with the preview still showing. Swiping back thaws
  // it exactly as it was, so the skeleton would stay until a refresh. Clear the preview when the page is left,
  // when it is restored from that cache, and on every back or forward step.
  useEffect(() => {
    const clear = () => setPreview(null);
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) clear();
    };
    window.addEventListener("pagehide", clear);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("popstate", clear);
    return () => {
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("popstate", clear);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ClickCatcher queryClient={queryClient} setPreview={setPreview}>
        <PreviewContext.Provider value={preview}>{children}</PreviewContext.Provider>
      </ClickCatcher>
    </QueryClientProvider>
  );
}

function ClickCatcher({
  children,
  queryClient,
  setPreview,
}: {
  children: ReactNode;
  queryClient: QueryClient;
  setPreview: (preview: PagePreview | null) => void;
}) {
  useEffect(() => {
    // This runs on window, after React and Next.js have handled the tap. Showing the preview any earlier swaps out
    // the page, and the tapped link with it, before Next.js's <Link> sees the tap; the browser then follows the
    // link with a full page load instead of an in-app navigation. A preview is only shown for a tap that Next.js
    // took for an in-app navigation, which it marks by preventing the browser's default.
    function onClick(event: MouseEvent) {
      if (!event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const raw = anchor.getAttribute("href");
      if (!raw || raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("tel:")) return;
      let url: URL;
      try {
        url = new URL(anchor.href, location.href);
      } catch {
        return;
      }
      if (url.origin !== location.origin || (url.protocol !== "http:" && url.protocol !== "https:")) return;
      const nextPath = decodePath(url.pathname);
      if (nextPath === decodePath(location.pathname)) return;
      const key = keyForPath(nextPath);
      if (!key) return;
      setPreview({ pathname: nextPath, data: queryClient.getQueryData([...key]) ?? null });
      window.scrollTo(0, 0);
    }
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, [queryClient, setPreview]);
  return children;
}

function decodePath(pathname: string) {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}
