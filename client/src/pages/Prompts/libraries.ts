import { CODING_CATEGORIES, CODING_PROMPTS } from "./codingPrompts";
import { UIUX_CATEGORIES, UIUX_PROMPTS } from "./uiuxPrompts";
import { IMAGE_CATEGORIES, IMAGE_PROMPTS } from "./imagePrompts";
import { WRITING_CATEGORIES, WRITING_PROMPTS } from "./writingPrompts";
import { DATA_CATEGORIES, DATA_PROMPTS } from "./dataPrompts";
import { AUTOMATION_CATEGORIES, AUTOMATION_PROMPTS } from "./automationPrompts";

/** Every text prompt library on /prompts, in tab order. The id is the tab's hash. */

export type LibraryPrompt = {
  id: string;
  title: string;
  category: string;
  level: string;
  summary: string;
  tags: string[];
  prompt: string;
};

export type Lib = { id: string; label: string; noun: string; prompts: LibraryPrompt[]; categories: readonly string[] };

export const LIBS: Lib[] = [
  { id: "coding", label: "Coding", noun: "coding", prompts: CODING_PROMPTS, categories: CODING_CATEGORIES },
  { id: "uiux", label: "UI/UX", noun: "UI/UX", prompts: UIUX_PROMPTS, categories: UIUX_CATEGORIES },
  { id: "image", label: "Image", noun: "image", prompts: IMAGE_PROMPTS, categories: IMAGE_CATEGORIES },
  { id: "writing", label: "Writing", noun: "writing", prompts: WRITING_PROMPTS, categories: WRITING_CATEGORIES },
  { id: "data", label: "Data & SQL", noun: "data and SQL", prompts: DATA_PROMPTS, categories: DATA_CATEGORIES },
  { id: "automation", label: "Automation", noun: "automation", prompts: AUTOMATION_PROMPTS, categories: AUTOMATION_CATEGORIES },
];
