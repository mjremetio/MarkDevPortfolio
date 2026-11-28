import { useQuery } from "@tanstack/react-query";

/** CMS section via react-query (cached across routes), bundled default until it lands. */
export function useContentSection<T>(section: string, fallback: T): [T, boolean] {
  const q = useQuery<T>({ queryKey: [`/api/content/${section}`] });
  return [q.data ?? fallback, q.isFetched];
}
