"use client";

import { useEffect } from "react";
import { IconX } from "@/components/Icons";

export function Modal({
  open,
  title,
  onClose,
  children,
  size = "md",
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  size?: "md" | "lg" | "xl";
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <button
        type="button"
        className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`relative w-full rounded-t-2xl sm:rounded-xl border border-line bg-paper-raised shadow-xl shadow-ink/10 p-5 sm:p-6 animate-fade-up max-h-[92dvh] overflow-y-auto ${
          size === "xl" ? "sm:max-w-5xl" : size === "lg" ? "sm:max-w-xl" : "sm:max-w-md"
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <h2 id="modal-title" className="font-display text-lg sm:text-xl text-ink pr-6">
            {title}
          </h2>
          <button
            type="button"
            className="icon-btn shrink-0"
            aria-label="Close"
            onClick={onClose}
          >
            <IconX className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
