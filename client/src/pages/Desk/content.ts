import {
  getAboutContent,
  getContactContent,
  getHeroContent,
  getProjectsContent,
  getSkillsContent,
} from "@/utils/contentLoader";

/** Loose shapes of the CMS sections the desk scene renders. */
export interface DeskContent {
  hero: {
    greeting?: string;
    name: string;
    title: string;
    shortDescription?: string;
    stats?: { value: string; label: string }[];
  };
  about: {
    title?: string;
    subtitle?: string;
    description?: string[];
    features?: { title: string; description: string }[];
    statItems?: { label: string; value: string }[];
  };
  projects: {
    projects: {
      title: string;
      description: string;
      technologies?: string[];
      liveLink?: string;
      githubLink?: string;
      imagePlaceholder?: string;
    }[];
  };
  skills: {
    categories: { title: string; skills: { name: string; percentage: number }[] }[];
    technologies?: { name: string }[];
  };
  contact: {
    email?: string;
    description?: string;
    contactInfo?: { type: string; value: string; link?: string }[];
    socialLinks?: { name: string; url: string }[];
    availableFor?: { type: string }[];
  };
}

const SECTIONS = ["hero", "about", "projects", "skills", "contact"] as const;

export function defaultDeskContent(): DeskContent {
  return {
    hero: getHeroContent() as DeskContent["hero"],
    about: getAboutContent() as DeskContent["about"],
    projects: getProjectsContent() as DeskContent["projects"],
    skills: getSkillsContent() as DeskContent["skills"],
    contact: getContactContent() as DeskContent["contact"],
  };
}

/** Fetch the live CMS content, falling back to bundled defaults per section. */
export async function loadDeskContent(): Promise<DeskContent> {
  const base = defaultDeskContent();
  const results = await Promise.all(
    SECTIONS.map(async (s) => {
      try {
        const res = await fetch(`/api/content/${s}`);
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null;
      }
    }),
  );
  const merged = { ...base } as Record<string, unknown>;
  SECTIONS.forEach((s, i) => {
    if (results[i] && typeof results[i] === "object") merged[s] = results[i];
  });
  return merged as unknown as DeskContent;
}
