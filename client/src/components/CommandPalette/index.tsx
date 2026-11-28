import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "wouter";
import "./palette.css";

/**
 * Site-wide ⌘K / Ctrl+K command palette. This launcher is tiny and always
 * mounted; the palette itself (and the prompt/tool data it searches) loads on
 * first open.
 */

const Palette = lazy(() => import("./Palette"));
const OPEN_EVENT = "palette:open";

export const openPalette = () => window.dispatchEvent(new Event(OPEN_EVENT));

/** Small header button that opens the palette and shows the shortcut. */
export function PaletteButton({ className = "" }: { className?: string }) {
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <button type="button" className={`cp-trigger ${className}`} onClick={openPalette} aria-label="Search the site">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <kbd>{mac ? "⌘" : "Ctrl"} K</kbd>
    </button>
  );
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [path] = useLocation();
  const disabled = path.startsWith("/admin") || path.startsWith("/maglogin");

  useEffect(() => {
    if (disabled) return;
    const show = () => {
      setLoaded(true);
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setLoaded(true);
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, show);
    };
  }, [disabled]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (disabled) return null;
  return (
    <>
      {loaded && (
        <Suspense fallback={null}>
          <Palette open={open} onOpenChange={setOpen} onToast={setToast} />
        </Suspense>
      )}
      {toast && (
        <div className="cp-toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
