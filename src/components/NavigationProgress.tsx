"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconSpinner } from "@/components/Icons";
import { NAVIGATE_EVENT } from "@/lib/navigation";

function isInternalNav(anchor: HTMLAnchorElement) {
  if (anchor.target === "_blank" || anchor.hasAttribute("download")) return false;
  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return false;
  }
  if (href.startsWith("http://") || href.startsWith("https://")) {
    try {
      return new URL(href).origin === window.location.origin;
    } catch {
      return false;
    }
  }
  return href.startsWith("/");
}

export function NavigationProgress() {
  const pathname = usePathname();
  const [pending, setPending] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setPending(false);
    if (timer.current) window.clearTimeout(timer.current);
  }, [pathname]);

  useEffect(() => {
    function begin() {
      setPending(true);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setPending(false), 12000);
    }

    function onClick(event: MouseEvent) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
        return;
      }
      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor || !isInternalNav(anchor)) return;
      const next = anchor.getAttribute("href")?.split("?")[0] || "";
      if (next === pathname) return;
      begin();
    }

    window.addEventListener(NAVIGATE_EVENT, begin);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener(NAVIGATE_EVENT, begin);
      document.removeEventListener("click", onClick, true);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [pathname]);

  if (!pending) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[80]" aria-live="polite" aria-busy="true">
      <div className="nav-progress-bar" />
      <div className="absolute inset-0 bg-paper/35 backdrop-blur-[1px]" />
      <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 pointer-events-none">
        <div className="flex items-center gap-2 rounded-full border border-line bg-paper-raised/95 px-4 py-2 shadow-[var(--shadow-pill)]">
          <IconSpinner className="h-4 w-4 text-crimson" />
          <span className="font-ui text-sm text-ink">Loading…</span>
        </div>
      </div>
    </div>
  );
}