import { useEffect } from "react";
import { SITE, seoPages, type SeoPage } from "@/seo";

/**
 * Per-route title, description, canonical and share tags for this SPA.
 * Pass a key from seo.ts, or a plain title (and description) for pages that
 * aren't listed there. Restores the previous values on unmount.
 */

const PAGES = seoPages(__SITE_COUNTS__);

const SELECTORS: [string, (p: SeoPage) => string][] = [
  ['meta[name="description"]', (p) => p.description],
  ['meta[property="og:title"]', (p) => p.title],
  ['meta[property="og:description"]', (p) => p.description],
  ['meta[property="og:url"]', (p) => SITE + p.path],
  ['meta[property="og:image"]', (p) => SITE + p.image],
  ['meta[property="og:image:alt"]', (p) => p.imageAlt],
  ['meta[name="twitter:title"]', (p) => p.title],
  ['meta[name="twitter:description"]', (p) => p.description],
  ['meta[name="twitter:image"]', (p) => SITE + p.image],
];

export function usePageMeta(keyOrTitle: keyof ReturnType<typeof seoPages> | (string & {}), description?: string) {
  useEffect(() => {
    const page: SeoPage | undefined = PAGES[keyOrTitle as keyof typeof PAGES];
    const prevTitle = document.title;
    document.title = page?.title ?? keyOrTitle;

    const restore: (() => void)[] = [];
    const set = (el: Element | null, attr: string, value: string | undefined) => {
      if (!el || value === undefined) return;
      const prev = el.getAttribute(attr);
      el.setAttribute(attr, value);
      restore.push(() => (prev === null ? el.removeAttribute(attr) : el.setAttribute(attr, prev)));
    };

    if (page) {
      for (const [sel, get] of SELECTORS) set(document.head.querySelector(sel), "content", get(page));
      set(document.head.querySelector('link[rel="canonical"]'), "href", SITE + page.path);
    } else {
      set(document.head.querySelector('meta[name="description"]'), "content", description);
    }
    return () => {
      document.title = prevTitle;
      restore.reverse().forEach((r) => r());
    };
  }, [keyOrTitle, description]);
}
