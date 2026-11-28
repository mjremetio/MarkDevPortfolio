import { useEffect } from "react";

/**
 * Per-route <title> and meta description for this client-rendered SPA.
 * Restores the previous values on unmount so navigating back to the
 * homepage keeps the tags from index.html.
 */
export function usePageMeta(title: string, description?: string) {
  useEffect(() => {
    const prevTitle = document.title;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const prevDesc = meta?.content;
    document.title = title;
    if (meta && description) meta.content = description;
    return () => {
      document.title = prevTitle;
      if (meta && prevDesc !== undefined) meta.content = prevDesc;
    };
  }, [title, description]);
}
