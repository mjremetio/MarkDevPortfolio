// Image-generation prompts library for the /prompts page.
// Original fill-in templates for building strong prompts for Midjourney, Flux and GPT image models.
// Placeholders in [square brackets] are meant to be replaced before sending.

export type ImageCategory =
  | "Product shots"
  | "Avatars & portraits"
  | "Thumbnails & covers"
  | "Backgrounds & textures"
  | "Illustrations & icons"
  | "UI mockups & screens"
  | "Brand & marketing"
  | "Photo edits & variations";

export interface ImagePrompt {
  id: string; // kebab-case, unique
  title: string; // short, sentence case, starts with a verb
  category: ImageCategory;
  level: "Beginner" | "Intermediate" | "Advanced";
  summary: string; // one sentence: what it gets you
  tags: string[]; // 2-4 short lowercase tags
  prompt: string; // the full prompt, ready to paste
}

export const IMAGE_CATEGORIES: ImageCategory[] = [
  "Product shots",
  "Avatars & portraits",
  "Thumbnails & covers",
  "Backgrounds & textures",
  "Illustrations & icons",
  "UI mockups & screens",
  "Brand & marketing",
  "Photo edits & variations",
];

export const IMAGE_PROMPTS: ImagePrompt[] = [
  // ---------------------------------------------------------------------------
  // Product shots
  // ---------------------------------------------------------------------------
  {
    id: "img-studio-product-hero",
    title: "Write a clean studio hero shot for a product",
    category: "Product shots",
    level: "Beginner",
    summary:
      "Turns a short product description into a polished studio image prompt, adapted for Midjourney, Flux and GPT image models.",
    tags: ["product", "studio", "hero"],
    prompt: `Write an image prompt for a clean studio hero shot of my product.

Subject: [the product, e.g. "matte black ceramic coffee mug with a cork base"]
Key details that must show: [logo position, material, texture, colour, any text on it]
Composition and framing: [e.g. "centred, three-quarter angle, product fills 60% of the frame, lots of empty space on the left for a headline"]
Lighting: [e.g. "large softbox from the left, soft fill from the right, subtle rim light"]
Lens / camera: [e.g. "100mm macro, f/8, product photography"]
Colour palette: [background and accent colours, e.g. "warm off-white seamless background, terracotta accent"]
Mood: [e.g. "calm, premium, minimal"]
Aspect ratio: [e.g. 4:5 for a shop listing, 16:9 for a website hero]
Avoid: [e.g. "extra handles, warped logo, busy props, reflections of the photographer"]

Please:
1. Combine the inputs into one clear prompt that starts with the subject, then framing, lighting, camera, palette and mood.
2. Keep every product detail I listed. Do not add features the product does not have.
3. Write three versions:
   - Midjourney: short comma-separated phrases, then --ar [ratio] --style raw --stylize 100, and a --no list built from my avoid notes.
   - Flux: two or three detailed natural-language sentences that describe the scene like a photographer's brief, with the avoid notes written as "no ..." phrases at the end.
   - GPT image: plain sentences, any text on the product written in "double quotes" exactly as it should appear.
4. Suggest one variation that changes only the lighting, so I can compare.

Output: the three model versions in labelled blocks, then the lighting variation in one line.`,
  },
  {
    id: "img-lifestyle-product-scene",
    title: "Place a product in a believable lifestyle scene",
    category: "Product shots",
    level: "Intermediate",
    summary:
      "Builds a prompt that shows the product being used in a real setting, without the scene overpowering the product.",
    tags: ["product", "lifestyle", "scene"],
    prompt: `Write an image prompt that shows my product in use, in a real-looking setting.

Subject: [the product and its key visual details]
Who or what uses it: [e.g. "a pair of hands only, no face", "a fictional person in their 30s working from home"]
Setting: [e.g. "small sunny apartment kitchen, morning"]
Composition and framing: [e.g. "product sharp in the foreground, scene softly blurred behind, rule of thirds"]
Lighting: [e.g. "natural window light from the right, warm, gentle shadows"]
Lens / camera: [e.g. "35mm, f/2, shallow depth of field, editorial lifestyle photography"]
Colour palette: [e.g. "sage green, oak, cream, one pop of the brand orange"]
Mood: [e.g. "relaxed, honest, everyday"]
Aspect ratio: [e.g. 1:1 for Instagram, 3:2 for a website section]
Avoid: [e.g. "fake smiles, stock-photo posing, extra fingers, clutter, visible brand names other than mine"]

Please:
1. Make the product the clear focal point. Describe where it sits in the frame and what is in focus.
2. Add 2 or 3 props that support the story, and say why each one belongs. Cut anything that competes with the product.
3. If a person appears, keep them fictional and generic. Do not describe any real person or celebrity.
4. Write three versions:
   - Midjourney: phrases in priority order, then --ar [ratio] --style raw --stylize [50-150] and a --no list.
   - Flux: a detailed natural-language paragraph covering subject, setting, light, lens and mood, ending with what to leave out.
   - GPT image: plain sentences, any visible text in "double quotes".
5. List the 3 most likely failure points (hands, product shape, logo) and a fix for each.

Output: the three versions in labelled blocks, then the failure points as a short list.`,
  },
  {
    id: "img-product-listing-set",
    title: "Write a full set of product listing images",
    category: "Product shots",
    level: "Intermediate",
    summary:
      "Gives you six matched prompts for a shop listing: front, angle, detail, scale, flat lay and lifestyle.",
    tags: ["product", "ecommerce", "batch"],
    prompt: `Write me 6 image prompts for a product listing, so the set looks like one consistent shoot.

Subject: [product name and key visual details]
Where the images will be used: [e.g. "Shopify product page", "Etsy listing", "Amazon"]
Shared style for the whole set:
- Lighting: [e.g. "soft daylight studio"]
- Lens / camera: [e.g. "85mm, f/5.6"]
- Colour palette: [background and accent colours]
- Mood: [e.g. "bright, trustworthy"]
- Aspect ratio: [e.g. 1:1 for all, or list per shot]
Avoid across the set: [e.g. "props that look like included items, warped text, harsh shadows"]

The 6 shots:
1. Front view on a plain background
2. Three-quarter angle
3. Close-up of the most important detail: [which detail]
4. Scale shot next to a familiar object or in a hand
5. Flat lay with a few related props
6. Lifestyle shot in use: [setting]

Please:
1. For each shot, give the subject line, composition and framing, and any change to lighting. Keep everything else from the shared style so the set matches.
2. Write each shot in three versions: Midjourney (phrases, --ar, --style raw, --stylize, --no), Flux (detailed natural language), and GPT image (plain sentences, text in "double quotes").
3. Tell me which shot is most likely to come out inconsistent and how to fix it, for example by reusing a seed, a style reference image, or the first image as a reference.

Output: six numbered sections, each with three labelled versions, then a short consistency note.`,
  },
  {
    id: "img-product-line-prompt-system",
    title: "Build a reusable prompt system for a product line",
    category: "Product shots",
    level: "Advanced",
    summary:
      "Creates a locked style block and a fill-in template so every product in a range is shot the same way.",
    tags: ["product", "consistency", "system"],
    prompt: `Help me build a reusable image prompt system so every product in my range looks like it came from the same shoot.

Products in the range: [list 3 to 10 products with their key visual details]
Brand look: [describe or attach 2 to 4 reference images you like]
Where images will be used: [site, marketplace, ads, social]
Model(s) I use: [Midjourney, Flux, GPT image, or several]

Fixed style parameters to lock:
- Composition and framing: [e.g. "centred, 15 degree angle, product fills 55% of frame"]
- Lighting: [e.g. "key light top left, white bounce right, soft floor shadow"]
- Lens / camera or medium: [e.g. "90mm, f/8, high-end catalogue photography"]
- Colour palette: [hex codes if you have them]
- Mood: [3 words]
- Aspect ratio: [one ratio per use, e.g. 4:5 listing, 16:9 banner]
- Avoid: [shared negative list]

Please:
1. Write a locked "style block" for each model that never changes between products.
2. Write a short "product slot" template with only the parts that change: subject, material, colour and one hero detail.
3. Show how to join the two for each model:
   - Midjourney: product phrases first, style block after, then --ar, --style raw, --stylize, --no, plus how to use --sref or --cref with a reference image and a fixed --seed.
   - Flux: one detailed paragraph, product sentence first, style block sentences after, negatives at the end.
   - GPT image: plain sentences, label text in "double quotes", and a note to attach the first approved image as a reference.
4. Fill the system in for two of my products as worked examples.
5. Give me a 5-point checklist to review each new image against the set before I publish it.

Output: the style blocks, the product slot template, the joined examples per model, and the review checklist.`,
  },

  // ---------------------------------------------------------------------------
  // Avatars & portraits
  // ---------------------------------------------------------------------------
  {
    id: "img-avatar-from-own-photo",
    title: "Turn my own photo into a stylised avatar",
    category: "Avatars & portraits",
    level: "Beginner",
    summary:
      "Writes an image-to-image prompt that turns your own photo into an illustrated avatar while keeping it recognisably you.",
    tags: ["avatar", "portrait", "style"],
    prompt: `Write an image prompt that turns my own photo into a stylised avatar for my profiles.

Reference: [attach a clear photo of yourself. Only use your own photo, or one of someone who has said yes]
Subject: [e.g. "me, head and shoulders, slight smile"]
Features to keep: [e.g. "curly hair, glasses, beard shape, skin tone"]
Medium / style: [e.g. "flat vector illustration", "soft 3D render", "ink and watercolour"]
Composition and framing: [e.g. "head and shoulders, centred, facing slightly left, circle-crop safe"]
Lighting: [e.g. "soft front light, gentle shadow under the chin"]
Colour palette: [e.g. "navy background, warm skin tones, one teal accent"]
Mood: [e.g. "friendly, approachable, professional"]
Aspect ratio: [1:1 for most profile pictures]
Avoid: [e.g. "changing my face shape, smoothing skin too much, extra accessories, text"]

Please:
1. Write the prompt so it keeps the listed features and only changes the style.
2. Keep the subject in the centre with space around the head, so a circle crop does not cut the hair or chin.
3. Write three versions:
   - Midjourney: phrases, then --ar 1:1 --stylize [50-200], plus how to attach my photo as an image prompt or with --cref and a --cw value.
   - Flux: a detailed paragraph for an image-to-image or reference workflow, with a strength suggestion.
   - GPT image: plain sentences that say "use the attached photo of me as the reference" and list what must stay the same.
4. Do not describe any real public figure, and do not try to make it look like someone else.

Output: the three versions in labelled blocks, then one tip for getting a closer likeness.`,
  },
  {
    id: "img-fictional-character-portrait",
    title: "Design a portrait of a fictional person",
    category: "Avatars & portraits",
    level: "Intermediate",
    summary:
      "Builds a detailed portrait prompt for an invented person, useful for personas, stories or placeholder content.",
    tags: ["portrait", "fictional", "persona"],
    prompt: `Write an image prompt for a portrait of a fictional person who does not exist.

Who they are: [role and context, e.g. "a fictional small bakery owner for a user persona"]
Age range and look: [general description only, e.g. "late 40s, short grey hair, laugh lines, flour on apron"]
Composition and framing: [e.g. "waist-up, three-quarter turn, eyes to camera, slightly off-centre"]
Setting: [e.g. "inside the bakery, shelves of bread softly blurred"]
Lighting: [e.g. "warm window light from the left, soft fill"]
Lens / camera or medium: [e.g. "50mm, f/2.2, documentary portrait photography" or "oil painting"]
Colour palette: [e.g. "warm browns, cream, muted blue apron"]
Mood: [e.g. "proud, tired, kind"]
Aspect ratio: [e.g. 4:5]
Avoid: [e.g. "glamour retouching, plastic skin, extra fingers, resemblance to any real person"]

Please:
1. Give the person a short backstory in one line to guide expression and clothing, then turn it into visual details only.
2. Keep them clearly fictional. Do not name or describe any real person, celebrity or public figure.
3. Write three versions:
   - Midjourney: phrases in priority order, then --ar [ratio] --style raw --stylize [50-150] and a --no list.
   - Flux: a detailed natural-language paragraph, the way you would brief a portrait photographer.
   - GPT image: plain sentences, with any visible signage in "double quotes".
4. Add one alternative expression and one alternative setting I can swap in.

Output: the backstory line, the three versions in labelled blocks, then the two swaps.`,
  },
  {
    id: "img-persona-avatar-set",
    title: "Write a matching avatar set for fictional personas",
    category: "Avatars & portraits",
    level: "Intermediate",
    summary:
      "Gives you a consistent set of avatars for made-up users, testimonials in mockups or team placeholders.",
    tags: ["avatar", "persona", "batch"],
    prompt: `Write me [number, e.g. 6] image prompts for a matching set of avatars for fictional personas.

Where they will be used: [e.g. "user personas in a UX deck", "placeholder testimonials in a mockup"]
Personas: [list each one with role, age range and one visual trait, e.g. "freelance designer, 20s, bright yellow headphones"]
Shared style for the set:
- Medium: [e.g. "flat vector", "clay 3D", "soft studio photo"]
- Composition and framing: [e.g. "head and shoulders, centred, same head size in every image"]
- Lighting: [e.g. "even soft light from the front"]
- Colour palette: [background colours, one per persona or one for all]
- Mood: [e.g. "friendly, diverse, modern"]
- Aspect ratio: [1:1]
Avoid: [e.g. "real people, logos, text, mismatched styles"]

Please:
1. Keep every persona fictional. Do not base any of them on a real person.
2. Vary age, skin tone, hair and clothing across the set in a natural way, without stereotypes.
3. Write each avatar in three versions: Midjourney (phrases, --ar 1:1, --stylize, --no, plus a shared --sref or --seed note), Flux (detailed natural language), and GPT image (plain sentences).
4. Add a short note on how to keep the set consistent: reuse the same style block, seed or reference image.
5. If these will appear as testimonials, remind me to label them as illustrative so no one mistakes them for real customers.

Output: one numbered section per persona with three labelled versions, then the consistency note.`,
  },
  {
    id: "img-character-reference-sheet",
    title: "Create a character reference sheet for a mascot",
    category: "Avatars & portraits",
    level: "Advanced",
    summary:
      "Plans an original character with a turnaround sheet and pose prompts, so it stays consistent across many images.",
    tags: ["character", "mascot", "consistency"],
    prompt: `Help me design an original mascot or character and write prompts that keep it consistent across many images.

Character idea: [e.g. "a small friendly robot that helps developers debug"]
Personality: [3 to 5 traits]
Where it will appear: [site, docs, stickers, social, onboarding]
Medium / style: [e.g. "soft 3D toy render", "flat vector with thick outlines"]
Colour palette: [3 to 5 colours with hex codes if you have them]
Mood: [e.g. "playful, helpful, a little nerdy"]
Aspect ratio: [e.g. 3:2 for the sheet, 1:1 for single poses]
Avoid: [e.g. "resemblance to existing famous characters, extra limbs, inconsistent eye shape"]

Please:
1. Write a locked character description: body shape, proportions, face, colours and 2 or 3 signature details. Make it clearly original, not a copy of an existing brand character.
2. Write a reference sheet prompt: front, side, back and three-quarter views on a plain background, with composition, framing and lighting stated.
3. Write 5 pose prompts (e.g. waving, thinking, celebrating, confused, pointing), each with its own framing but the same locked description.
4. Give each prompt in three versions:
   - Midjourney: locked description first, then pose, then --ar, --stylize, --no, and how to use --cref or --sref with the approved sheet and a fixed --seed.
   - Flux: detailed natural language, plus how to use the sheet as a reference image or train a small LoRA if I need many images.
   - GPT image: plain sentences that say "keep the character exactly as in the attached reference".
5. List the 3 details most likely to drift and a check for each.

Output: the locked description, the sheet prompt, the 5 pose prompts in three versions, then the drift checklist.`,
  },

  // ---------------------------------------------------------------------------
  // Thumbnails & covers
  // ---------------------------------------------------------------------------
  {
    id: "img-youtube-thumbnail",
    title: "Write a bold video thumbnail prompt",
    category: "Thumbnails & covers",
    level: "Beginner",
    summary:
      "Creates a high-contrast thumbnail prompt that reads at small sizes, with room for a short title.",
    tags: ["thumbnail", "video", "contrast"],
    prompt: `Write an image prompt for a video thumbnail that reads clearly at small sizes.

Video topic: [e.g. "I rebuilt my portfolio in one weekend"]
Subject: [the one main thing in the image, e.g. "a laptop showing a glowing dark website"]
Person in shot: [none, or "me, from the attached photo", or "a fictional developer"]
Composition and framing: [e.g. "subject on the right third, empty left side for 3 to 4 words of text"]
Lighting: [e.g. "strong rim light, dark background, subject brightly lit"]
Lens / camera or medium: [e.g. "wide 24mm, slight low angle" or "3D render"]
Colour palette: [e.g. "deep purple background, neon green accent"]
Mood: [e.g. "exciting, surprising"]
Aspect ratio: [16:9]
Text to show, if any: [3 to 4 words max, or leave blank and add text later in an editor]
Avoid: [e.g. "tiny details, clutter, more than one focal point, misspelled text"]

Please:
1. Keep to one focal point and one clear idea. Remove anything that will not read at 160 pixels wide.
2. Leave a clean area for text even if the model adds none.
3. Write three versions:
   - Midjourney: phrases, then --ar 16:9 --stylize [100-250] and a --no list. Do not ask Midjourney to render text; I will add it later.
   - Flux: a detailed natural-language description; include the text only if it is 1 to 4 words.
   - GPT image: plain sentences, with the exact title text in "double quotes" and its position stated.
4. If a person appears, only use my own photo or a fictional person.

Output: the three versions in labelled blocks, then two alternative headline texts of 4 words or fewer.`,
  },
  {
    id: "img-blog-cover-set",
    title: "Write cover image prompts for a batch of blog posts",
    category: "Thumbnails & covers",
    level: "Beginner",
    summary:
      "Turns a list of post titles into matching cover image prompts that share one visual style.",
    tags: ["blog", "cover", "batch"],
    prompt: `Write me one cover image prompt for each of these blog posts, all in the same visual style.

Post titles: [paste 3 to 10 titles]
Shared style:
- Medium: [e.g. "isometric 3D illustration", "minimal flat shapes", "moody photo"]
- Composition and framing: [e.g. "single central object, generous empty space at the top for the title"]
- Lighting: [e.g. "soft top light, long gentle shadows"]
- Colour palette: [2 to 4 colours]
- Mood: [e.g. "calm, technical, clear"]
- Aspect ratio: [e.g. 1200x630 social card, so 1.91:1, or 16:9]
Avoid: [e.g. "text in the image, generic robots for every AI post, clichéd light bulbs"]

Please:
1. For each post, pick one concrete visual metaphor that matches the actual topic. No generic stock ideas.
2. Write each cover in three versions: Midjourney (phrases, --ar, --stylize, --no), Flux (detailed natural language), GPT image (plain sentences).
3. Keep the shared style identical across all covers so they look like a series.

Output: one numbered section per post with the metaphor in one line and the three labelled versions.`,
  },
  {
    id: "img-cover-with-title-text",
    title: "Write a cover image with the title rendered in it",
    category: "Thumbnails & covers",
    level: "Intermediate",
    summary:
      "Builds a prompt for covers that include readable title text, with tips for the models that render text best.",
    tags: ["cover", "typography", "text"],
    prompt: `Write an image prompt for a cover that includes readable title text.

Use: [e.g. "ebook cover", "course cover", "podcast artwork", "talk title slide"]
Title text: [exact words, keep it short]
Subtitle or author line: [exact words, or none]
Subject / main visual: [e.g. "a paper plane made of code lines"]
Composition and framing: [e.g. "title in the top third, visual centred below, author line at the bottom"]
Typography style: [e.g. "bold geometric sans serif, all caps, tight letter spacing"]
Lighting: [e.g. "soft gradient glow behind the visual"]
Medium: [e.g. "flat vector", "3D render", "risograph print"]
Colour palette: [e.g. "cream background, black type, one orange accent"]
Mood: [e.g. "confident, modern"]
Aspect ratio: [e.g. 2:3 for a book, 1:1 for a podcast]
Avoid: [e.g. "misspelled words, extra letters, random small text, busy backgrounds behind type"]

Please:
1. Put the exact title and subtitle in "double quotes" in every version, and describe where each sits.
2. Write three versions:
   - GPT image: plain sentences, text in "double quotes", font style and placement described clearly. This model usually renders text best, so make this the main version.
   - Flux: a detailed paragraph with the text in "double quotes"; note that short titles render more reliably.
   - Midjourney: phrases with the text in "double quotes", --ar [ratio] --stylize [50-150] --style raw, and a note that I may need to fix the text in an editor.
3. Give me a fallback plan: the same prompt with no text, plus a short note on where to add the type in Figma or Canva.

Output: the three versions in labelled blocks, then the no-text fallback.`,
  },
  {
    id: "img-thumbnail-ab-variants",
    title: "Generate controlled thumbnail variants for testing",
    category: "Thumbnails & covers",
    level: "Advanced",
    summary:
      "Writes a base thumbnail prompt plus variants that each change one thing, so you can test what actually lifts clicks.",
    tags: ["thumbnail", "testing", "variants"],
    prompt: `Help me create thumbnail variants for an A/B test, where each variant changes only one thing.

Video or post topic: [title and one-line summary]
Audience: [who clicks on this and why]
Current thumbnail: [attach it or describe it, or "none yet"]
Base parameters:
- Subject: [main visual]
- Composition and framing: [layout]
- Lighting: [setup]
- Lens / camera or medium: [style]
- Colour palette: [colours]
- Mood: [feeling]
- Aspect ratio: [16:9]
- Avoid: [negatives]

Please:
1. Write the base prompt from my parameters.
2. Write 4 variants, each changing one variable only: (a) colour palette, (b) composition, (c) subject or metaphor, (d) mood or expression. State the hypothesis for each, e.g. "warmer colours stand out in a feed of blue thumbnails".
3. Write every prompt in three versions: Midjourney (phrases, --ar 16:9, --style raw, --stylize, --no, same --seed across variants), Flux (detailed natural language, same seed), and GPT image (plain sentences, any text in "double quotes").
4. Tell me how to keep everything else identical: same seed, same reference, same text overlay added afterwards.
5. Suggest how to judge the result: which metric, how long to run, and what difference is too small to trust.

Output: the base prompt, a table of variants (Variant | What changes | Hypothesis), the prompts per model, then the testing notes.`,
  },

  // ---------------------------------------------------------------------------
  // Backgrounds & textures
  // ---------------------------------------------------------------------------
  {
    id: "img-hero-gradient-background",
    title: "Write a soft abstract background for a hero section",
    category: "Backgrounds & textures",
    level: "Beginner",
    summary:
      "Creates an abstract background prompt with a calm area where headline text stays readable.",
    tags: ["background", "hero", "abstract"],
    prompt: `Write an image prompt for an abstract background behind a website hero section.

Subject: [e.g. "soft flowing gradient shapes", "blurred light trails", "frosted glass blobs"]
Where the text will sit: [e.g. "left half", "centre"]
Composition and framing: [e.g. "shapes concentrated on the right, calm and nearly empty on the left"]
Lighting: [e.g. "soft glow from the top right"]
Medium: [e.g. "3D render", "grainy gradient", "macro photo of light"]
Colour palette: [2 to 4 colours or hex codes]
Mood: [e.g. "calm, futuristic, premium"]
Aspect ratio: [e.g. 16:9 or 21:9 for wide screens]
Avoid: [e.g. "text, logos, sharp high-contrast detail behind the headline, recognisable objects"]

Please:
1. Keep the text area low in contrast so white or dark type stays readable.
2. Write three versions:
   - Midjourney: phrases, then --ar [ratio] --stylize [100-300] and --no text, logo.
   - Flux: a detailed natural-language description of shapes, colour and light, ending with what to leave out.
   - GPT image: plain sentences, and state clearly that there should be no text.
3. Suggest a dark mode version that keeps the same shapes with a darker palette.

Output: the three versions in labelled blocks, then the dark mode version in one line per model.`,
  },
  {
    id: "img-seamless-texture-tile",
    title: "Write a seamless tileable texture",
    category: "Backgrounds & textures",
    level: "Intermediate",
    summary:
      "Builds a prompt for a repeating texture you can use as a CSS background, 3D material or print pattern.",
    tags: ["texture", "seamless", "pattern"],
    prompt: `Write an image prompt for a seamless, tileable texture.

Subject / material: [e.g. "recycled kraft paper", "brushed aluminium", "hand-drawn doodle icons pattern"]
Use: [e.g. "CSS background", "3D material in Three.js", "packaging print"]
Composition and framing: [e.g. "flat top-down view, even detail across the whole frame, no focal point"]
Lighting: [e.g. "flat even light, no directional shadows" for tiling]
Medium / camera: [e.g. "macro photo scan", "vector pattern"]
Colour palette: [colours or hex codes]
Mood: [e.g. "warm, handmade"]
Aspect ratio: [1:1 is easiest to tile]
Scale of detail: [e.g. "small grain, about 50 repeats across a desktop screen"]
Avoid: [e.g. "vignetting, visible seams, one-off features that show the repeat, text"]

Please:
1. Describe the texture so the detail is even across the frame and nothing stands out as a repeat marker.
2. Write three versions:
   - Midjourney: phrases, then --tile --ar 1:1 --stylize [50-150] --style raw and a --no list.
   - Flux: detailed natural language that stresses flat lighting, even detail and seamless edges.
   - GPT image: plain sentences that ask for a seamless repeating texture with no text.
3. Explain how to test the tile (offset it by half in an editor and look for seams) and how to fix a seam.
4. If it is for 3D, list which extra maps I may need (normal, roughness) and how to make them from the image.

Output: the three versions in labelled blocks, then the test and fix steps.`,
  },
  {
    id: "img-section-background-set",
    title: "Write a set of matching section backgrounds",
    category: "Backgrounds & textures",
    level: "Intermediate",
    summary:
      "Gives you several background prompts for different page sections that feel like one family.",
    tags: ["background", "batch", "website"],
    prompt: `Write me [number, e.g. 5] image prompts for backgrounds behind different sections of one website.

Site and brand: [what the site is and its look in one line]
Sections: [list them, e.g. "hero, features, testimonials, pricing, footer CTA"]
Shared parameters:
- Medium: [e.g. "soft 3D shapes", "grainy gradients", "topographic lines"]
- Lighting: [e.g. "soft ambient glow"]
- Colour palette: [colours or hex codes]
- Mood: [3 words]
- Aspect ratio: [e.g. 16:9, or a tall ratio like 9:16 for mobile]
Avoid: [e.g. "text, logos, busy detail behind content, recognisable objects"]

Please:
1. Give each section its own composition and framing, matched to where content sits (e.g. "detail along the bottom edge only" for a section with cards in the middle).
2. Keep the hero the boldest and make later sections quieter, so the page does not feel loud everywhere.
3. Write each background in three versions: Midjourney (phrases, --ar, --stylize, --no text, a shared --seed or --sref), Flux (detailed natural language), and GPT image (plain sentences, no text).
4. Note how to export them: format, size and how to keep file weight down for the web.

Output: one numbered section per background with its framing in one line and three labelled versions, then the export notes.`,
  },
  {
    id: "img-brand-background-system",
    title: "Design a background system with text-safe zones",
    category: "Backgrounds & textures",
    level: "Advanced",
    summary:
      "Plans a family of backgrounds across sizes and themes, each with defined safe areas for text and UI.",
    tags: ["background", "system", "brand"],
    prompt: `Help me design a system of generated backgrounds that work across my site, slides and social posts.

Brand: [name, what it does, and 3 words for its personality]
Brand colours: [hex codes]
Places they will be used: [e.g. "web hero, blog covers, slide decks, LinkedIn banners, Instagram posts"]
Light and dark themes: [yes or no]
Base parameters:
- Subject / motif: [e.g. "flowing ribbons", "dot grid with glow", "paper cut layers"]
- Lighting: [setup]
- Medium: [style]
- Mood: [feeling]
- Avoid: [negatives]

Please:
1. For each placement, give the aspect ratio, the text-safe zone (as a rough percentage of the frame) and where the motif should sit.
2. Write a locked style block for the motif, palette, lighting and medium, plus a slot for composition and aspect ratio that changes per placement.
3. Write the full prompt for each placement in three versions:
   - Midjourney: phrases, --ar per placement, --stylize, --style raw, --no text, and a shared --sref and --seed.
   - Flux: detailed natural language, style block first, placement-specific framing after.
   - GPT image: plain sentences with the safe zone described in words, e.g. "keep the left 40 percent nearly empty".
4. Write light and dark variants by changing only the palette lines.
5. Give a short checklist: contrast against body text, file size, and how it looks when cropped for mobile.

Output: a placement table (Placement | Ratio | Safe zone | Motif position), the style block, prompts per placement and model, then the checklist.`,
  },

  // ---------------------------------------------------------------------------
  // Illustrations & icons
  // ---------------------------------------------------------------------------
  {
    id: "img-spot-illustration",
    title: "Write a spot illustration for a feature section",
    category: "Illustrations & icons",
    level: "Beginner",
    summary:
      "Creates a small illustration prompt that explains one feature at a glance, in a clean style.",
    tags: ["illustration", "feature", "spot"],
    prompt: `Write an image prompt for a small spot illustration that explains one feature.

Feature it explains: [e.g. "automatic backups every night"]
Subject / metaphor: [e.g. "a cloud with a small shield and a moon", or ask me to suggest one]
Composition and framing: [e.g. "single object group, centred, on a plain background, lots of padding"]
Lighting: [e.g. "flat, no shadows" or "soft top light with a short shadow"]
Medium / style: [e.g. "flat vector, rounded shapes, 2px outlines"]
Colour palette: [2 or 3 brand colours plus a neutral]
Mood: [e.g. "reassuring, simple"]
Aspect ratio: [e.g. 4:3 or 1:1]
Avoid: [e.g. "text, tiny details, gradients if I need to vectorise it, generic robots"]

Please:
1. If I did not give a metaphor, suggest 3 options and pick the clearest one.
2. Write three versions:
   - Midjourney: phrases, then --ar [ratio] --stylize [50-150] and --no text, gradient, photo.
   - Flux: detailed natural language describing shapes, outline weight, colours and background.
   - GPT image: plain sentences, and ask for a plain or transparent-looking background.
3. Tell me how to turn it into a clean SVG if I need one.

Output: the chosen metaphor, the three versions in labelled blocks, then the SVG tip.`,
  },
  {
    id: "img-consistent-icon-set",
    title: "Write prompts for a consistent icon set",
    category: "Illustrations & icons",
    level: "Intermediate",
    summary:
      "Builds a shared icon style and one prompt per icon, so a whole set comes out matching.",
    tags: ["icons", "batch", "consistency"],
    prompt: `Write me image prompts for a set of [number] icons that look like one family.

Icons needed: [list them, e.g. "invoice, client, calendar, payment, report, settings"]
Where they will be used: [e.g. "feature grid on a landing page", "app navigation"]
Shared style:
- Medium: [e.g. "3D clay icons", "flat line icons", "glassmorphism"]
- Composition and framing: [e.g. "single object, centred, same size, 15% padding, front-facing"]
- Lighting: [e.g. "soft top-left light, small soft shadow"]
- Colour palette: [colours or hex codes]
- Mood: [e.g. "friendly, clean"]
- Aspect ratio: [1:1]
Avoid: [e.g. "text, letters on objects, different angles per icon, busy backgrounds"]

Please:
1. Write one shared style block, then a short subject line for each icon. Pick the simplest object that a user will recognise for each concept.
2. Write each icon in three versions: Midjourney (subject, style block, --ar 1:1, --stylize, --no, shared --sref and --seed), Flux (detailed natural language), and GPT image (plain sentences).
3. Flag any icon that is hard to show as an object and suggest a clearer metaphor.
4. Note that line icons for UI are usually better drawn as SVG by hand or taken from a library, and say when generated icons make sense.

Output: the style block, one line per icon with its three versions, then the flagged icons.`,
  },
  {
    id: "img-empty-state-illustrations",
    title: "Write illustrations for empty and error states",
    category: "Illustrations & icons",
    level: "Intermediate",
    summary:
      "Gives you matched illustration prompts for empty lists, errors, offline and success screens in your app.",
    tags: ["illustration", "empty state", "batch"],
    prompt: `Write me image prompts for the empty, error and success state illustrations in my app.

App: [what it does in one line]
States needed: [e.g. "no projects yet, no search results, 404, offline, payment failed, all done"]
Shared style:
- Medium: [e.g. "flat vector with soft grain", "line art with one accent colour"]
- Composition and framing: [e.g. "small scene, centred, fits in a 240px square, plain background"]
- Lighting: [e.g. "flat"]
- Colour palette: [colours or hex codes]
- Mood: [e.g. "kind and light, never blaming the user"]
- Aspect ratio: [1:1 or 4:3]
Avoid: [e.g. "text, sad or scary imagery for errors, details that vanish at small sizes"]

Please:
1. For each state, suggest a simple scene that matches the feeling: helpful for empty, calm for errors, cheerful for success.
2. Write each one in three versions: Midjourney (phrases, --ar, --stylize, --no text, shared --sref), Flux (detailed natural language), and GPT image (plain sentences).
3. Suggest a short line of UI copy to sit under each illustration, under 10 words.

Output: one section per state with the scene idea, three labelled versions, and the copy line.`,
  },
  {
    id: "img-illustration-style-guide",
    title: "Define a house illustration style and its prompts",
    category: "Illustrations & icons",
    level: "Advanced",
    summary:
      "Turns reference images into a written illustration style guide with reusable prompt blocks for each model.",
    tags: ["illustration", "style guide", "system"],
    prompt: `Help me define a house illustration style for my brand and turn it into reusable prompts.

References: [attach 3 to 6 illustrations you like, and say what you like about each]
Brand: [what it does, audience and personality]
Where illustrations will appear: [site, docs, onboarding, social, slides]
Colour palette: [hex codes]
Any must-nots: [e.g. "no people", "no 3D", "nothing that looks like a specific known artist"]

Please:
1. Describe the style in plain terms: shapes, line weight, texture, shading, perspective, level of detail and how people or objects are drawn. Do not name or copy a living artist.
2. Turn that into fixed parameters: composition rules, lighting, medium, colour palette with usage ratios, mood, default aspect ratios, and a standard avoid list.
3. Write a locked style block for each model:
   - Midjourney: phrases plus --stylize, --style raw, --sref with my references, and a shared --seed.
   - Flux: a detailed natural-language paragraph, plus when to consider training a LoRA on approved images.
   - GPT image: plain sentences, and how to attach an approved image as a style reference.
4. Write a fill-in template for new illustrations: subject, scene, framing and aspect ratio slots.
5. Fill it in for 3 example subjects from my list of uses.
6. Write a 6-point review checklist to accept or reject new images against the style.

Output: the plain-language style description, the parameter table, the style blocks per model, the template, the 3 examples, and the checklist.`,
  },

  // ---------------------------------------------------------------------------
  // UI mockups & screens
  // ---------------------------------------------------------------------------
  {
    id: "img-device-mockup-scene",
    title: "Write a device mockup scene for my screenshot",
    category: "UI mockups & screens",
    level: "Beginner",
    summary:
      "Creates a prompt for a laptop or phone scene with a blank screen, ready for you to drop your real screenshot in.",
    tags: ["mockup", "device", "portfolio"],
    prompt: `Write an image prompt for a device mockup scene where I will place my own screenshot afterwards.

Device: [e.g. "silver laptop", "modern smartphone", "tablet and phone together"]
Screen: [blank, plain green or plain white, so I can composite my screenshot later]
Setting: [e.g. "clean wooden desk with a plant and a coffee", "plain studio background"]
Composition and framing: [e.g. "three-quarter angle, device fills 60% of the frame, screen facing the camera"]
Lighting: [e.g. "soft daylight from a window on the left"]
Lens / camera: [e.g. "50mm, f/4, product photography"]
Colour palette: [e.g. "warm neutrals to match my site's beige and charcoal"]
Mood: [e.g. "calm, professional"]
Aspect ratio: [e.g. 16:9 for a case study header]
Avoid: [e.g. "fake UI on the screen, brand logos on the device, glare on the screen, extra devices"]

Please:
1. Ask for a blank, evenly lit screen with a clear edge, because image models do not reproduce real UI accurately.
2. Write three versions:
   - Midjourney: phrases, then --ar [ratio] --style raw --stylize [50-100] and --no logo, text, interface.
   - Flux: a detailed natural-language description stressing the blank screen and its angle.
   - GPT image: plain sentences, and say "the screen is plain white with nothing on it".
3. Explain how to place my real screenshot on the screen in Figma or Photoshop with a perspective transform.

Output: the three versions in labelled blocks, then the compositing steps.`,
  },
  {
    id: "img-dashboard-concept-shot",
    title: "Write a UI concept shot for a dashboard idea",
    category: "UI mockups & screens",
    level: "Intermediate",
    summary:
      "Builds a prompt for a polished concept image of an interface, useful for moodboards and early pitches.",
    tags: ["ui", "concept", "dashboard"],
    prompt: `Write an image prompt for a concept shot of an interface idea. This is for exploring a look, not a final design.

Product: [what it does and who uses it]
Screen: [e.g. "analytics dashboard with a revenue chart, KPI cards and a recent activity list"]
Style direction: [e.g. "dark glassmorphism", "clean light SaaS", "brutalist"]
Composition and framing: [e.g. "straight-on flat screen" or "floating screen at a slight angle with depth"]
Lighting: [e.g. "soft glow from UI elements, dark ambient background"]
Medium: [e.g. "high-fidelity UI render", "Dribbble-style shot"]
Colour palette: [colours or hex codes]
Mood: [e.g. "focused, premium, calm"]
Aspect ratio: [e.g. 4:3 or 16:9]
Labels to show: [a few short labels, e.g. "Revenue", "Active users", or none]
Avoid: [e.g. "gibberish text everywhere, cluttered widgets, real company logos"]

Please:
1. Describe the layout in plain words: what sits where and how big. Keep the number of widgets small so it stays readable.
2. Keep labels to a few short words, because long text usually comes out garbled.
3. Write three versions:
   - Midjourney: phrases, then --ar [ratio] --stylize [100-250] --no list. Expect placeholder text.
   - Flux: a detailed paragraph describing layout, colours and light, with short labels in "double quotes".
   - GPT image: plain sentences with each label in "double quotes". This usually gives the cleanest text.
4. Tell me what to take from the result into Figma (colour, spacing, mood) and what to ignore (fake data, unreadable text).

Output: the layout description, the three versions in labelled blocks, then the take and ignore notes.`,
  },
  {
    id: "img-case-study-visuals",
    title: "Write a visual set for a portfolio case study",
    category: "UI mockups & screens",
    level: "Intermediate",
    summary:
      "Gives you matched prompts for the header, process and result images of a case study page.",
    tags: ["portfolio", "case study", "batch"],
    prompt: `Write me [number, e.g. 5] image prompts for the visuals on one portfolio case study page.

Project: [what you built, for whom, and the stack]
Real assets I already have: [screenshots, logos, diagrams. These stay real; the generated images support them]
Images needed: [e.g. "header scene, problem illustration, process collage background, device mockup scene, result highlight background"]
Shared style:
- Medium: [e.g. "soft 3D", "clean photo", "flat vector"]
- Lighting: [setup]
- Colour palette: [project or brand colours]
- Mood: [3 words]
- Aspect ratio: [per image or shared]
Avoid: [e.g. "fake UI that could be mistaken for the real product, fake client logos, invented results shown as charts"]

Please:
1. For each image, give its purpose on the page, its composition and framing, and where real screenshots or text will go.
2. Never generate fake UI, charts or numbers that could be read as the real product or real results. Use blank screens or abstract visuals instead.
3. Write each image in three versions: Midjourney (phrases, --ar, --style raw, --stylize, --no, shared --sref), Flux (detailed natural language), and GPT image (plain sentences, any text in "double quotes").

Output: one numbered section per image with its purpose, framing and three labelled versions.`,
  },
  {
    id: "img-moodboard-to-ui-prompts",
    title: "Turn a UI moodboard into a set of style prompts",
    category: "UI mockups & screens",
    level: "Advanced",
    summary:
      "Analyses reference screens and writes prompts that explore three distinct visual directions for your product.",
    tags: ["moodboard", "ui", "exploration"],
    prompt: `Help me turn a moodboard of UI references into image prompts that explore visual directions for my product.

Product: [what it does, who uses it, on what devices]
References: [attach 4 to 8 screens you like, with one line each on what you like]
Screen to explore: [e.g. "onboarding welcome screen", "pricing page"]
Hard constraints: [e.g. "must work in dark mode", "WCAG AA contrast", "brand blue #2453FF"]

Please:
1. Pull out the shared traits across the references: layout, type style, colour use, depth, imagery and density.
2. Propose 3 distinct directions that fit my product, each with a name and one-line rationale.
3. For each direction, fill these parameters: subject (the screen and its key elements), composition and framing, lighting, medium, colour palette with hex codes, mood, aspect ratio, and avoid notes.
4. Write each direction in three versions:
   - Midjourney: phrases, --ar, --stylize, --style raw, --no, and --sref with the most relevant references.
   - Flux: a detailed paragraph describing the screen layout and look.
   - GPT image: plain sentences with any UI labels in "double quotes".
5. For each direction, list what to carry into a real Figma design and what generated images get wrong (text, alignment, real data).
6. Recommend one direction and say why, based on my constraints.

Output: the shared traits list, a direction table, the prompts per direction and model, the carry-over notes, and the recommendation.`,
  },

  // ---------------------------------------------------------------------------
  // Brand & marketing
  // ---------------------------------------------------------------------------
  {
    id: "img-social-post-graphic",
    title: "Write a social post graphic for an announcement",
    category: "Brand & marketing",
    level: "Beginner",
    summary:
      "Creates a prompt for a scroll-stopping announcement graphic with a short headline in it.",
    tags: ["social", "announcement", "graphic"],
    prompt: `Write an image prompt for a social media graphic that announces something.

Announcement: [e.g. "my new course launches Monday", "we just shipped dark mode"]
Headline text: [exact words, 6 or fewer]
Platform: [Instagram, LinkedIn, X, Threads]
Subject / main visual: [e.g. "a phone screen glowing in the dark", or ask me to suggest one]
Composition and framing: [e.g. "headline top centre, visual in the lower two thirds"]
Lighting: [e.g. "dramatic spotlight on the visual"]
Medium: [e.g. "3D render", "bold flat graphic", "photo"]
Colour palette: [brand colours or hex codes]
Mood: [e.g. "exciting, confident"]
Aspect ratio: [1:1 or 4:5 for feeds, 9:16 for stories]
Avoid: [e.g. "misspelled text, extra small text, fake badges, clutter"]

Please:
1. Keep one message and one visual.
2. Write three versions:
   - GPT image: plain sentences, headline in "double quotes", position and type style described.
   - Flux: a detailed paragraph with the headline in "double quotes".
   - Midjourney: phrases with --ar [ratio] --stylize [100-200] --no list, and a note that I may add the text afterwards.
3. Suggest a caption of under 40 words to go with the post. Use only the facts I gave you.

Output: the three versions in labelled blocks, then the caption.`,
  },
  {
    id: "img-ad-creative-variants",
    title: "Write ad creative variants for one offer",
    category: "Brand & marketing",
    level: "Intermediate",
    summary:
      "Produces several ad image prompts that pitch one offer from different angles, sized for each placement.",
    tags: ["ads", "variants", "marketing"],
    prompt: `Write me [number, e.g. 4] ad image prompts for one offer, each taking a different angle.

Offer: [what you sell and the main benefit]
Audience: [who it is for]
Placements: [e.g. "Meta feed 4:5, stories 9:16, LinkedIn 1.91:1"]
Brand colours: [hex codes]
Brand do-nots: [e.g. "no stock handshake images", "no red"]
Shared parameters:
- Lighting: [default setup]
- Lens / camera or medium: [default style]
- Mood: [default feeling]
- Avoid: [shared negatives, e.g. "fake testimonials, invented stats, competitor logos"]

Angles to cover:
1. The problem before
2. The result after
3. The product in use
4. A bold visual metaphor

Please:
1. For each angle, define the subject, composition and framing, colour palette use and mood shift.
2. Write each one in three versions: Midjourney (phrases, --ar per placement, --style raw, --stylize, --no), Flux (detailed natural language), and GPT image (plain sentences, any headline in "double quotes").
3. Do not invent prices, stats, reviews or claims. Any text on the image must come from what I gave you.
4. Note what to crop or move when resizing between placements.

Output: one section per angle with its parameters and three labelled versions, then the resize notes.`,
  },
  {
    id: "img-logo-concept-exploration",
    title: "Explore logo concepts with image prompts",
    category: "Brand & marketing",
    level: "Intermediate",
    summary:
      "Generates logo direction prompts for early exploration, with honest notes on vectorising and trademark checks.",
    tags: ["logo", "branding", "exploration"],
    prompt: `Write image prompts to explore logo concepts for my brand. These are for direction only; the final logo will be redrawn as a vector.

Brand name: [exact name]
What it does: [one line]
Personality: [3 to 5 words]
Ideas or symbols to try: [e.g. "a bracket shape", "a leaf", or ask me to suggest some]
Logo type: [wordmark, lettermark, symbol, or combination]
Composition and framing: [e.g. "centred on a plain background, plenty of padding"]
Medium: [e.g. "flat vector, solid fills, no gradients"]
Colour palette: [1 to 3 colours]
Mood: [e.g. "trustworthy, modern"]
Aspect ratio: [1:1]
Avoid: [e.g. "gradients, photo effects, tiny details, mock-ups, resemblance to existing well-known logos"]

Please:
1. Suggest 5 concept directions, each with a one-line idea.
2. For each, write three versions:
   - Midjourney: phrases, --ar 1:1 --style raw --stylize [50-150] --no gradient, shadow, photo, mockup.
   - Flux: a detailed natural-language description of the mark and any letters.
   - GPT image: plain sentences with the brand name in "double quotes" exactly as spelled.
3. Remind me that generated logos need to be redrawn as clean vectors, and that I should check for similar existing trademarks before using one.

Output: the 5 concepts, each with three labelled versions, then the next steps.`,
  },
  {
    id: "img-campaign-visual-system",
    title: "Plan a campaign visual system across channels",
    category: "Brand & marketing",
    level: "Advanced",
    summary:
      "Builds a campaign key visual, its locked parameters and adapted prompts for every channel and size.",
    tags: ["campaign", "system", "marketing"],
    prompt: `Help me plan the visuals for a marketing campaign so every channel feels like one campaign.

Campaign: [what it is promoting, dates and goal]
Audience: [who and where they spend time]
Key message: [one sentence]
Channels and sizes: [e.g. "site hero 16:9, email header 3:1, Instagram 4:5 and 9:16, LinkedIn 1.91:1"]
Brand guide: [colours, fonts, do and do-not rules, or attach]
Truth rules: [only real claims; list the facts and numbers I am allowed to show]

Please:
1. Propose 2 key visual concepts with a name and rationale, and recommend one.
2. For the chosen concept, define locked parameters: subject, lighting, lens / camera or medium, colour palette, mood and avoid list.
3. For each channel, define the aspect ratio, composition and framing, text-safe area, and how the subject is cropped or rearranged.
4. Write the prompt for each channel in three versions:
   - Midjourney: phrases, --ar per channel, --style raw, --stylize, --no, a shared --sref and --seed.
   - Flux: a detailed paragraph, locked parameters first.
   - GPT image: plain sentences, any headline in "double quotes", using only the facts I listed.
5. List any image that could mislead (fake people as customers, invented results) and how to avoid it.
6. Give a production checklist: naming, sizes, file formats, alt text for each image.

Output: the concept comparison, the locked parameters, a channel table, prompts per channel and model, the risk list and the checklist.`,
  },

  // ---------------------------------------------------------------------------
  // Photo edits & variations
  // ---------------------------------------------------------------------------
  {
    id: "img-background-swap-own-photo",
    title: "Swap the background on my own photo",
    category: "Photo edits & variations",
    level: "Beginner",
    summary:
      "Writes an edit prompt that replaces the background of your photo while keeping you exactly the same.",
    tags: ["edit", "background", "photo"],
    prompt: `Write an image edit prompt that replaces the background of my own photo.

Photo: [attach your own photo, or one you have permission to edit]
What must not change: [e.g. "my face, hair, clothes, pose and skin tone"]
New background subject: [e.g. "soft blurred modern office", "plain warm grey studio backdrop"]
Composition and framing: [keep the current crop, or e.g. "extend to 16:9 with me on the right third"]
Lighting: [match the light on me, e.g. "soft light from the left", so it looks natural]
Lens / camera look: [e.g. "50mm, f/2, background softly out of focus"]
Colour palette: [e.g. "neutral greys with a hint of navy"]
Mood: [e.g. "professional, approachable"]
Aspect ratio: [same as original, or a new one]
Avoid: [e.g. "changing my face, smoothing skin, halo edges around hair, mismatched shadows"]

Please:
1. Write the edit as clear instructions: what to keep, what to replace, and how to match the light.
2. Write three versions:
   - GPT image: plain sentences that start with "Using the attached photo of me, keep ... and replace the background with ...".
   - Flux: a detailed description for an edit or inpainting workflow, with which area to mask.
   - Midjourney: how to do it with the editor or vary region, plus the background prompt as phrases with --ar and --style raw.
3. Keep the result honest. Do not change my appearance in a way that would mislead, such as on a professional profile.

Output: the three versions in labelled blocks, then one tip for clean hair edges.`,
  },
  {
    id: "img-photo-variations",
    title: "Write variations of an image I already like",
    category: "Photo edits & variations",
    level: "Beginner",
    summary:
      "Creates prompts that keep what works in an existing image and change one thing at a time.",
    tags: ["variations", "remix", "iteration"],
    prompt: `Write prompts for variations of an image I already like, changing one thing at a time.

Original image: [attach it, and paste the prompt you used if you have it]
What I like and want to keep: [e.g. "the composition and the light"]
What to vary: [pick from: subject, composition and framing, lighting, lens / camera or medium, colour palette, mood, aspect ratio]
Avoid: [e.g. "losing the main subject, adding clutter"]

Please:
1. Describe the original in terms of the parameters above, so we have a baseline.
2. Write 4 variations, each changing only the parameter I chose (or one each if I chose several).
3. Write each variation in three versions:
   - Midjourney: phrases with the same --seed, --ar and --stylize as the original, plus how to use Vary (Subtle) or Vary (Strong) and the original as an image prompt.
   - Flux: a detailed paragraph, same seed, with the original as a reference image and a strength suggestion.
   - GPT image: plain sentences that say "keep everything in the attached image the same except ...".

Output: the baseline description, then 4 numbered variations with three labelled versions each.`,
  },
  {
    id: "img-restore-old-photo",
    title: "Restore and colourise an old family photo",
    category: "Photo edits & variations",
    level: "Intermediate",
    summary:
      "Writes a careful restoration prompt that repairs damage without inventing new faces or details.",
    tags: ["restore", "photo", "colourise"],
    prompt: `Write an image edit prompt to restore an old photo from my family or my own collection.

Photo: [attach the scan, the higher resolution the better]
Damage to fix: [e.g. "scratches, a fold line across the middle, faded contrast, small tear top left"]
Colourise: [yes or no]
Known colours, if any: [e.g. "grandmother's dress was dark green", "the car was red"]
Composition and framing: [keep original crop, or straighten and crop to a ratio]
Lighting: [keep the original light direction]
Medium / look: [e.g. "natural film photo look, light grain kept"]
Colour palette: [e.g. "soft natural 1960s tones"]
Mood: [e.g. "warm, true to the original"]
Aspect ratio: [same as original]
Avoid: [e.g. "changing faces, inventing new features, plastic skin, over-sharpening, modern clothing details"]

Please:
1. Write the edit instructions in order: repair damage, recover contrast, then colourise.
2. Stress that faces and expressions must stay true to the original. If a face is too damaged, keep it soft rather than inventing detail.
3. Write three versions:
   - GPT image: plain sentences starting with "Restore the attached photo ...".
   - Flux: a detailed description for an edit workflow, with which areas to mask and a low strength for faces.
   - Midjourney: note that Midjourney is weaker for faithful restoration, and give the best approach if I still want to use it.
4. Suggest how to compare the result with the original and what to check before sharing it with family.

Output: the three versions in labelled blocks, then the comparison checklist.`,
  },
  {
    id: "img-multi-step-edit-pass",
    title: "Plan a multi-step edit pass with masks",
    category: "Photo edits & variations",
    level: "Advanced",
    summary:
      "Breaks a complex edit into ordered steps with masks and prompts, so each change stays controlled.",
    tags: ["edit", "inpainting", "workflow"],
    prompt: `Help me plan a multi-step edit of an image so each change is controlled and easy to undo.

Image: [attach it, and note whether it is a photo, render or generated image]
Rights: [confirm it is your own image, a licensed image, or a fictional scene]
Edits I want: [list them, e.g. "remove the cables, extend the left side, change the wall to sage green, add a plant on the desk"]
Final parameters:
- Subject: [what the finished image shows]
- Composition and framing: [final crop]
- Lighting: [final light, matched across all edits]
- Lens / camera or medium: [keep the original look]
- Colour palette: [final colours]
- Mood: [final feeling]
- Aspect ratio: [final ratio]
- Avoid: [e.g. "mismatched shadows, repeated textures, changing people's faces"]

Please:
1. Order the edits so later steps do not undo earlier ones (usually: remove, extend, recolour, add, then final light match).
2. For each step, give: the area to mask, the prompt for the masked area, and a strength or denoise suggestion.
3. Write each step in three versions:
   - GPT image: plain sentences with the edit described exactly, "keep everything else the same".
   - Flux: a detailed inpainting or outpainting prompt with the mask described.
   - Midjourney: how to do it with vary region or zoom out and pan, with the prompt as phrases and --ar.
4. If any edit would make the image deceptive (fake evidence, misleading product claims, altering a real person), flag it and suggest an honest alternative.
5. Give a final check: light direction, edges, scale, repeated patterns and colour match.

Output: a numbered step plan with mask, strength and three model versions per step, then the final checklist.`,
  },
];
