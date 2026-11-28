// UI/UX design prompts library for the /prompts page.
// Original prompts written for pasting into Claude, ChatGPT or Claude Code.
// Placeholders in [square brackets] are meant to be replaced before sending.

export type UiuxCategory =
  | "Audit & critique"
  | "Layout & hierarchy"
  | "Typography & colour"
  | "Components & states"
  | "Forms & input"
  | "Accessibility"
  | "Design systems"
  | "Mobile & responsive"
  | "Microcopy & UX writing"
  | "Landing pages & conversion"
  | "Dashboards & data";

export interface UiuxPrompt {
  id: string; // kebab-case, unique
  title: string; // short, sentence case, starts with a verb
  category: UiuxCategory;
  level: "Beginner" | "Intermediate" | "Advanced";
  summary: string; // one sentence: what it gets you
  tags: string[]; // 2-4 short lowercase tags
  prompt: string; // the full prompt, ready to paste
}

export const UIUX_CATEGORIES: UiuxCategory[] = [
  "Audit & critique",
  "Layout & hierarchy",
  "Typography & colour",
  "Components & states",
  "Forms & input",
  "Accessibility",
  "Design systems",
  "Mobile & responsive",
  "Microcopy & UX writing",
  "Landing pages & conversion",
  "Dashboards & data",
];

export const UIUX_PROMPTS: UiuxPrompt[] = [
  // ---------------------------------------------------------------------------
  // Audit & critique
  // ---------------------------------------------------------------------------
  {
    id: "heuristic-audit-with-severity",
    title: "Run a heuristic audit with severity ratings",
    category: "Audit & critique",
    level: "Intermediate",
    summary:
      "Scores a screen against Nielsen's 10 usability heuristics and gives you a prioritised list of issues with fixes.",
    tags: ["audit", "heuristics", "usability"],
    prompt: `Act as a senior UX reviewer and run a heuristic evaluation of the screen I'm sharing.

Screen: [attach a screenshot, or paste the component/page code]
What the screen is for: [e.g. "users compare plans and start a free trial"]
Primary user: [who they are and how often they use this]
Platform: [web desktop, web mobile, iOS, Android]

Please:
1. Evaluate the screen against Nielsen's 10 usability heuristics. Skip any heuristic that genuinely doesn't apply and say why.
2. For each issue, give: the heuristic it breaks, where on the screen it is (describe the element precisely), what the user would experience, and a concrete fix.
3. Rate each issue on a 0-4 severity scale (0 = not a problem, 1 = cosmetic, 2 = minor, 3 = major, 4 = blocks the task). Base severity on frequency, impact and whether users can work around it.
4. Don't invent problems to fill the list. If something is done well, note it in one line so I don't break it.
5. If you can't tell something from a static screenshot (hover states, errors, timing), list it as "needs testing" rather than guessing.

Output: a table with columns Severity | Heuristic | Element | Problem | Fix, sorted by severity, then the top 3 fixes I should make first and why.`,
  },
  {
    id: "five-second-first-impression",
    title: "Simulate a five-second first-impression test",
    category: "Audit & critique",
    level: "Beginner",
    summary:
      "Tells you what a new visitor notices, understands and misses in the first few seconds on a page.",
    tags: ["first impression", "clarity", "audit"],
    prompt: `Simulate a five-second test on this page, the way a first-time visitor would see it.

Page: [attach a screenshot of the top of the page, or paste the hero section code]
Intended audience: [e.g. "freelance designers looking for invoicing software"]
What I want them to understand: [the one message or action that matters most]

Please:
1. List the first 3 things your eye lands on, in order, and explain why each one draws attention (size, contrast, position, colour, imagery).
2. In one sentence, say what you think this page offers and who it's for, based only on those five seconds.
3. Compare that with what I want them to understand. Is the main message in the top 3? If not, what is stealing attention from it?
4. Name the primary action you'd take. Is it obvious, or competing with other buttons and links?
5. Suggest up to 5 specific changes (e.g. "cut the headline to 8 words", "drop the secondary button to a text link") that would make the intended message land first.

Output: a short numbered list for each step. Keep it to what a visitor would actually notice, no general design theory.`,
  },
  {
    id: "competitor-ux-teardown",
    title: "Compare my screen against two competitors",
    category: "Audit & critique",
    level: "Intermediate",
    summary:
      "Produces a side-by-side teardown of how competitors handle the same task, with patterns worth borrowing and traps to avoid.",
    tags: ["competitive analysis", "patterns", "audit"],
    prompt: `I want a UX teardown comparing how my product and two competitors handle the same task.

Task being compared: [e.g. "creating a new project", "checking out with a saved card"]
My screen: [attach screenshot(s) or describe the flow step by step]
Competitor A: [attach screenshot(s) or describe]
Competitor B: [attach screenshot(s) or describe]

Please:
1. Map each product's flow as numbered steps, counting clicks, fields and decisions the user has to make.
2. Build a comparison table across: number of steps, required inputs, defaults and smart suggestions, feedback after each action, error handling, and how clearly progress is shown.
3. For each competitor, name 2 patterns worth borrowing and explain why they work for this task specifically.
4. Name anything competitors do that looks polished but adds friction, so I don't copy it.
5. Recommend changes to my flow, ordered by impact versus effort, and note where I already do better.

Output: the step maps, the comparison table, then a ranked list of recommendations with an impact (high/medium/low) and effort (high/medium/low) label for each.`,
  },
  {
    id: "task-flow-friction-audit",
    title: "Find friction across a multi-screen task flow",
    category: "Audit & critique",
    level: "Advanced",
    summary:
      "Walks a full user journey screen by screen to find drop-off points, dead ends and unnecessary decisions.",
    tags: ["user flow", "friction", "conversion"],
    prompt: `Audit this multi-screen flow for friction, as if you were a cautious first-time user with limited patience.

Flow: [e.g. "sign up > verify email > create workspace > invite team"]
Screens: [attach screenshots in order, or paste the route components]
Known metrics, if any: [e.g. "62% drop between step 2 and 3"]
User goal and context: [what they want and what device/situation they're in]

Please:
1. Go screen by screen. For each one, list: what the user must read, decide and do; anything that is unclear or asks for information they may not have to hand; and whether they can go back without losing work.
2. Identify dead ends (no next step, no way out), forced decisions that could be deferred, and repeated questions.
3. Flag moments of doubt: actions with unclear consequences, missing confirmation, or slow responses without feedback.
4. If I gave metrics, connect each drop-off to the most likely cause on that screen.
5. Propose a revised flow: which steps to remove, merge, defer until later, or make optional. Show the new step list.
6. Suggest 2-3 measurable success criteria for the revised flow.

Output: a per-screen annotated list, a "friction hotspots" table (Screen | Issue | Likely effect | Fix), the revised step list, and the success criteria.`,
  },

  // ---------------------------------------------------------------------------
  // Layout & hierarchy
  // ---------------------------------------------------------------------------
  {
    id: "fix-visual-hierarchy",
    title: "Fix the visual hierarchy of a cluttered page",
    category: "Layout & hierarchy",
    level: "Beginner",
    summary:
      "Ranks what matters on a busy page and gives you specific size, weight, colour and spacing changes to make it scannable.",
    tags: ["hierarchy", "layout", "clutter"],
    prompt: `This page feels cluttered and nothing stands out. Help me fix the visual hierarchy.

Page: [attach a screenshot, or paste the page code (HTML/JSX + CSS or Tailwind)]
What the page is for: [the main job users come here to do]
The single most important action: [e.g. "Book a call"]

Please:
1. List every distinct element on the page and rank it as primary (1 item), secondary (2-4 items) or tertiary (everything else), based on the page's job.
2. Describe how the current design actually ranks them visually and where it disagrees with your ranking.
3. For each mismatch, give a specific change using size, weight, colour, contrast, spacing or position. Prefer removing emphasis from tertiary items over adding emphasis to primary ones.
4. Point out anything that can be removed, collapsed or moved to another page without hurting the job.
5. If I pasted code, give the changes as concrete CSS or Tailwind values (e.g. "h2: text-2xl font-semibold, was text-3xl font-bold").

Output: the ranked element list, a before/after table of changes (Element | Current | Change to), and a one-paragraph description of how the page should now read top to bottom.`,
  },
  {
    id: "whitespace-and-grouping-pass",
    title: "Tidy spacing and grouping on a screen",
    category: "Layout & hierarchy",
    level: "Beginner",
    summary:
      "Uses proximity and consistent spacing to make related items read as groups, with exact spacing values to apply.",
    tags: ["spacing", "grouping", "proximity"],
    prompt: `The spacing on this screen is inconsistent and groups don't read as groups. Do a spacing and grouping pass.

Screen: [attach a screenshot or paste the component code]
Spacing scale I use, if any: [e.g. Tailwind defaults, or 4/8/12/16/24/32/48]

Please:
1. Identify the logical groups on the screen (e.g. "card title + meta", "form field + label + hint").
2. Check the proximity rule: space inside a group should be clearly smaller than space between groups. List every place it's broken.
3. List spacing values that look arbitrary or inconsistent for the same relationship (e.g. card padding 20px in one place, 24px in another).
4. Propose a small set of spacing roles (e.g. inline gap, related items, between groups, between sections) mapped to values from my scale.
5. Suggest where a divider, background tint or card is actually needed, and where whitespace alone would do the job better.

Output: a table of spacing roles and values, then an annotated list of changes (Element | Current spacing | New spacing | Reason). If I pasted code, include the updated classes or CSS.`,
  },
  {
    id: "design-responsive-grid",
    title: "Set up a layout grid for a content-heavy site",
    category: "Layout & hierarchy",
    level: "Intermediate",
    summary:
      "Defines columns, gutters, margins and max widths per breakpoint, plus how common sections sit on the grid.",
    tags: ["grid", "layout", "breakpoints"],
    prompt: `Help me define a layout grid for my site so pages stop being laid out by eye.

Type of site: [e.g. blog with docs section, SaaS marketing site, portfolio]
Typical content: [long-form text, image galleries, card lists, tables, sidebars]
Tech: [plain CSS Grid, Tailwind, a component library]
Breakpoints I already use, if any: [list]

Please:
1. Propose a grid for each breakpoint: number of columns, gutter width, outer margin and max content width. Explain the trade-offs briefly.
2. Set a comfortable reading measure for body text (characters per line) and say which columns long-form text should span.
3. Show how 5 common sections map onto the grid: hero, 3-up feature cards, article with sidebar, image gallery, full-bleed banner.
4. Define rules for when content may break out of the grid (full-bleed images, wide tables) and how.
5. Give implementation code: CSS custom properties and a grid container class, or a Tailwind config extension, plus one example section.

Output: a table of grid values per breakpoint, an annotated list of section placements (e.g. "feature cards: span 4 of 12 at lg, 6 of 12 at md, 12 at sm"), then the code.`,
  },
  {
    id: "stress-test-layout-content",
    title: "Stress-test a layout with real-world content",
    category: "Layout & hierarchy",
    level: "Advanced",
    summary:
      "Finds where a design breaks with long names, translations, missing images and extreme values, and how to harden it.",
    tags: ["edge cases", "layout", "i18n"],
    prompt: `My design looks fine with ideal placeholder content. Help me find where it breaks with real content.

Component or page: [attach a screenshot and paste the component code]
Content it displays: [e.g. user names, product titles, prices, avatars, descriptions]
Languages supported or planned: [e.g. English, German, Arabic]

Please:
1. List the stress cases for each piece of content: very long and very short strings, unbroken strings (URLs, emails), missing values, zero and huge numbers, missing or oddly sized images, many versus one item, and right-to-left text if relevant.
2. For each case, predict what happens with the current code (overflow, wrapping, misalignment, layout shift) and how bad it is.
3. Recommend a rule for each: truncate with tooltip, wrap and clamp to N lines, abbreviate numbers, reserve aspect ratio, show a fallback, and so on. Say which is right for this content and why.
4. Note German-style text expansion (roughly 30% longer) and RTL mirroring issues if I listed those languages.
5. Give the CSS/Tailwind changes needed (e.g. min-width: 0 on flex children, line-clamp, overflow-wrap: anywhere, aspect-ratio).

Output: a table (Content | Stress case | Current result | Rule | Code change), then a list of test strings I can paste into my fixtures.`,
  },

  // ---------------------------------------------------------------------------
  // Typography & colour
  // ---------------------------------------------------------------------------
  {
    id: "pick-font-pairing",
    title: "Choose a font pairing for a product",
    category: "Typography & colour",
    level: "Beginner",
    summary:
      "Suggests three free font pairings that fit your product's tone, with sizes, weights and where each font is used.",
    tags: ["typography", "fonts", "pairing"],
    prompt: `Help me choose fonts for my product.

Product: [what it is and who uses it]
Tone I want: [e.g. calm and trustworthy, technical and precise, warm and playful]
Where text appears most: [long articles, dense UI, marketing headlines, data tables]
Constraints: [free fonts only, must support Vietnamese/Cyrillic, performance budget, etc.]

Please:
1. Suggest 3 pairings (or a single family used two ways), all freely available, e.g. on Google Fonts.
2. For each pairing say: which font for headings and which for body/UI, why they work together (structure, x-height, contrast), and what tone they give.
3. Check practical needs: tabular numbers for data, a clear distinction between I, l and 1, language support, and how many weights I actually need to load.
4. Recommend one pairing and explain why it fits my product better than the others.
5. Give a starter setup for the recommended pairing: font-family stacks with fallbacks, the weights to load, and suggested sizes and line heights for h1, h2, h3, body and small text.

Output: a comparison table of the 3 pairings, the recommendation, then CSS (or Tailwind config) for the chosen pairing.`,
  },
  {
    id: "type-and-spacing-scale",
    title: "Build a type scale and spacing scale",
    category: "Typography & colour",
    level: "Intermediate",
    summary:
      "Generates a modular type scale and matching spacing scale as tokens, with fluid sizes and line heights ready to use.",
    tags: ["type scale", "spacing", "tokens"],
    prompt: `Create a type scale and a spacing scale for my project that work together.

Base body size: [e.g. 16px]
Fonts: [heading and body fonts]
Content density: [airy marketing site, balanced app, dense admin tool]
Tech: [CSS custom properties, Tailwind, SCSS]
Current sizes in use, if any: [paste them, or paste a CSS file so you can find them]

Please:
1. Pick a ratio for the type scale (e.g. 1.2, 1.25, 1.333) and justify it for my density. Produce 7-9 steps from caption to display.
2. For each step give: token name, size at mobile and desktop, a clamp() value for fluid sizing, line height, letter spacing and recommended weight.
3. Build a spacing scale on a 4px or 8px base with 10-12 steps, and show which steps pair with which type sizes (e.g. space below an h2).
4. If I pasted existing sizes, map each old value to the nearest new token and flag any that should be dropped.
5. Give usage rules: which token for page titles, section titles, card titles, body, labels, captions.

Output: a type token table, a spacing token table, the mapping from old values if provided, then ready-to-paste code (CSS variables or a Tailwind theme extension).`,
  },
  {
    id: "contrast-check-aa-palette",
    title: "Check contrast pairs and propose an AA palette",
    category: "Typography & colour",
    level: "Intermediate",
    summary:
      "Checks every text and background combination against WCAG 2.x contrast and suggests the smallest colour changes to pass AA.",
    tags: ["contrast", "colour", "wcag"],
    prompt: `Check my colour palette for contrast and give me a version that passes WCAG AA.

My colours: [paste hex values with their names/roles, or paste the CSS variables or Tailwind theme]
Where they're used: [e.g. "muted-text on card-bg", "white text on primary button"]
Theme(s): [light, dark, or both]

Please:
1. List every foreground/background pair in actual use (text, icons, borders of inputs, focus rings). If I didn't list usage, infer the likely pairs and say so.
2. Calculate the WCAG 2.x contrast ratio for each pair. Apply 4.5:1 for normal text, 3:1 for large text (24px+, or 18.66px+ bold) and 3:1 for UI components and meaningful graphics.
3. Mark each pair pass/fail. For each fail, propose the smallest adjustment (usually lightness only) that passes, keeping the hue so the brand still feels the same.
4. Flag places where colour alone carries meaning (e.g. red/green status) and suggest a second cue.
5. Return the corrected palette as tokens.

Output: a table (Pair | Use | Current ratio | Pass/Fail | Adjusted colour | New ratio), then the updated palette as CSS custom properties or a Tailwind colours object. Show your ratios to two decimal places.`,
  },
  {
    id: "dark-mode-palette",
    title: "Derive a dark mode palette from a light theme",
    category: "Typography & colour",
    level: "Advanced",
    summary:
      "Builds a dark theme with proper surface elevation, desaturated accents and checked contrast, rather than inverting colours.",
    tags: ["dark mode", "theming", "colour"],
    prompt: `I have a light theme and need a proper dark mode, not an inversion.

Light theme tokens: [paste CSS variables or Tailwind colours with names]
Brand colours that must stay recognisable: [list]
Components with special needs: [charts, code blocks, images, shadows, status badges]

Please:
1. Define dark surfaces as an elevation ladder (background, surface, raised, overlay) using off-black rather than pure #000, and say how elevation is shown without relying on shadows.
2. Map each light token to a dark counterpart. Desaturate and lighten accent colours so they don't vibrate on dark backgrounds, while keeping the hue.
3. Check contrast for text, icons and borders on each surface level (4.5:1 for body text, 3:1 for large text and UI parts) and fix any failures.
4. Handle the special cases: status colours, chart palettes, shadows (replace with borders or lighter surfaces), images that need dimming, and code syntax colours.
5. Recommend how to structure the tokens so components reference semantic names (e.g. --color-surface-raised) and only the theme layer changes.

Output: a token table (Token | Light value | Dark value | Notes), a contrast check table for the dark theme, and CSS that switches themes with prefers-color-scheme plus a data-theme attribute override.`,
  },

  // ---------------------------------------------------------------------------
  // Components & states
  // ---------------------------------------------------------------------------
  {
    id: "button-hierarchy-variants",
    title: "Define a clear button hierarchy",
    category: "Components & states",
    level: "Beginner",
    summary:
      "Sorts out primary, secondary, tertiary and destructive buttons with rules for when to use each and exact styles.",
    tags: ["buttons", "hierarchy", "components"],
    prompt: `My buttons are inconsistent and screens often have several that look equally important. Help me define a button hierarchy.

Current buttons: [attach a screenshot of a few screens, or paste the button component code]
Brand colours: [list]
Tech: [CSS, Tailwind, a component library]

Please:
1. Define the variants I need: primary, secondary, tertiary/ghost, destructive, and link-style. Remove any I don't need.
2. For each variant give the rule for when to use it (e.g. "one primary per view or section").
3. Specify each variant's styles for default, hover, active, focus-visible and disabled states: background, text colour, border, and focus ring. Make sure focus is visible and contrast passes WCAG AA.
4. Define sizes (small, medium, large) with height, horizontal padding, font size and icon size, keeping a minimum 44px touch target on mobile.
5. Look at my screenshots or code and point out where the current usage breaks these rules.

Output: a variant table (Variant | When to use | Default | Hover | Focus | Disabled), a size table, then the button styles as CSS or Tailwind classes.`,
  },
  {
    id: "empty-loading-error-success-states",
    title: "Design empty, loading, error and success states",
    category: "Components & states",
    level: "Intermediate",
    summary:
      "Specifies every state a data-driven component can be in, with layout, copy and behaviour for each.",
    tags: ["states", "empty state", "loading"],
    prompt: `Help me design all the states for a component that loads data. Right now I only designed the "happy path".

Component: [e.g. "project list", "search results", "notifications panel"]
Current design: [attach a screenshot or paste the component code]
Where its data comes from: [API call, user input, background job]
Typical load time: [e.g. 200ms usually, up to 5s on slow connections]

Please design these states:
1. First-time empty (user has never created anything): what it explains, the one action to take, and whether an illustration helps.
2. Empty because of filters or search: how to show what was searched and how to clear it.
3. Loading: skeleton versus spinner and why, how to avoid flashing for fast responses (e.g. only show after 300ms), and how to avoid layout shift.
4. Partial and slow loading: what to show if some data arrives late or it takes over 5 seconds.
5. Error: distinguish network error, permission error and server error, each with plain copy and a recovery action (retry, sign in, contact).
6. Success after an action: inline confirmation versus toast, and how long it stays.

For each state give: layout description, exact copy (heading, body, button label), behaviour, and the ARIA needed (e.g. aria-busy, role="status", role="alert").

Output: a table with one row per state, then component code (in my stack if I pasted code) that switches between the states.`,
  },
  {
    id: "modal-or-alternative",
    title: "Decide between a modal, drawer, popover or page",
    category: "Components & states",
    level: "Intermediate",
    summary:
      "Picks the right container for each interaction in your product, with criteria you can reuse for future features.",
    tags: ["modals", "patterns", "interaction"],
    prompt: `I tend to put everything in modals. Help me choose the right container for each interaction.

Interactions I need to design: [list them, e.g. "edit profile", "confirm delete", "filter results", "view order details", "create invoice"]
Product type and platform: [e.g. B2B web app, mostly desktop]
Current approach: [attach screenshots or describe]

Please:
1. Set out decision criteria: does the user need the page behind for reference, how much content and input is involved, is the action destructive, does it need its own URL, and how often is it used.
2. Apply the criteria to each interaction and choose one of: inline edit, popover, modal dialog, side drawer, full page, or toast/undo instead of confirmation.
3. For each choice, note the key behaviour: how it opens and closes, focus handling, what happens to unsaved input on close, and mobile behaviour.
4. Flag any interaction where "undo" is better than a confirmation modal.
5. Turn the criteria into a short decision checklist my team can reuse.

Output: a table (Interaction | Container | Why | Key behaviour notes), then the reusable checklist as 5-7 yes/no questions.`,
  },
  {
    id: "combobox-interaction-spec",
    title: "Write a full interaction spec for a complex component",
    category: "Components & states",
    level: "Advanced",
    summary:
      "Produces a developer-ready spec covering states, keyboard behaviour, ARIA and edge cases for a combobox or similar widget.",
    tags: ["spec", "interaction", "aria"],
    prompt: `Write a complete interaction spec for a complex component so a developer can build it without guessing.

Component: [e.g. "searchable multi-select combobox", "date range picker", "editable data grid cell"]
Context: [where it's used and what data it holds, e.g. "assign up to 10 tags from 2,000 options loaded from an API"]
Current design: [attach a screenshot or paste existing code, if any]

Please cover:
1. Anatomy: every part (input, list, option, chip, clear button, etc.) with its purpose.
2. States: default, focused, open, typing/filtering, loading results, no results, option highlighted, option selected, max reached, disabled, read-only, error.
3. A state transition list: event > from state > to state (e.g. "Escape while open > open > closed, keep input text").
4. Keyboard behaviour for every key that matters (Arrow keys, Enter, Escape, Tab, Backspace, Home/End), following the WAI-ARIA Authoring Practices pattern for this widget.
5. ARIA roles, states and properties, plus what a screen reader should announce at each key moment.
6. Edge cases: async results arriving out of order, very long option labels, pasting multiple values, selection outside the visible list, mobile behaviour.

Output: anatomy list, states table, transition table, keyboard table (Key | Behaviour), ARIA table (Element | Role/attributes), and an edge-case list. No prose essays.`,
  },

  // ---------------------------------------------------------------------------
  // Forms & input
  // ---------------------------------------------------------------------------
  {
    id: "shorten-a-long-form",
    title: "Cut a long form down to what's needed",
    category: "Forms & input",
    level: "Beginner",
    summary:
      "Challenges every field in a form and tells you which to remove, defer, infer or make optional.",
    tags: ["forms", "fields", "conversion"],
    prompt: `My form is too long and people abandon it. Help me cut it down.

Form purpose: [e.g. "sign up for a free trial", "request a quote"]
Current fields: [list them, or attach a screenshot, or paste the form code]
What the business does with the data: [why each field was added, if known]

Please:
1. For every field, decide: keep, remove, defer (ask later, after the user gets value), infer (e.g. country from IP, city from postcode), or make optional.
2. Explain each decision in one line, focusing on what the user gets versus what they're asked to give.
3. Flag fields that cause hesitation (phone number, company size, budget) and suggest how to reduce that, such as explaining why you ask.
4. Recommend field order and grouping for what remains, and whether it should be one step or several.
5. Check labels and placeholders: every field needs a visible label, and placeholders must not replace labels.

Output: a table (Field | Decision | Reason), the final field list in order, and a short list of copy changes (e.g. helper text explaining why you ask for phone).`,
  },
  {
    id: "inline-validation-rules",
    title: "Write inline validation rules for a form",
    category: "Forms & input",
    level: "Intermediate",
    summary:
      "Defines when each field validates, what the messages say and how errors are announced, so validation helps instead of nags.",
    tags: ["validation", "forms", "errors"],
    prompt: `Design the validation behaviour for my form. I want it helpful, not annoying.

Form: [paste the form code, attach a screenshot, or list fields with their types]
Rules each field must follow: [e.g. "password: 12+ chars", "username: unique, checked by API"]
Tech: [plain HTML, React Hook Form, Formik, Zod, etc.]

Please:
1. Define the timing policy: validate on blur for most fields, don't show errors while the user is still typing for the first time, re-validate on change once a field has shown an error, and validate everything on submit.
2. For each field list: the rules, when each rule is checked, the exact error message, and any helper text shown before an error happens.
3. Handle async checks (e.g. username taken): debounce time, loading indicator, and what happens if the user submits before it finishes.
4. On submit with errors: focus the first invalid field, show an error summary at the top if the form is long, and keep everything the user typed.
5. Accessibility: link messages with aria-describedby, set aria-invalid, and make sure errors are announced without stealing focus on every keystroke.
6. Write messages that say how to fix the problem ("Use at least 12 characters"), not just what's wrong ("Invalid password").

Output: a validation table (Field | Rule | When checked | Message), then the implementation in my stack, including the schema if I use one.`,
  },
  {
    id: "smart-input-formats",
    title: "Design input formats for phone, date and address fields",
    category: "Forms & input",
    level: "Intermediate",
    summary:
      "Chooses input types, masks, autocomplete attributes and parsing rules so tricky fields accept what people actually type.",
    tags: ["inputs", "autocomplete", "formatting"],
    prompt: `Help me design the tricky fields in my form so they accept what people really type.

Fields: [e.g. phone, date of birth, card expiry, postcode, address, currency amount]
Countries/locales supported: [list]
Current implementation: [paste the input code or attach a screenshot]

Please, for each field:
1. Choose the right HTML input type and inputmode (e.g. type="tel", inputmode="numeric") and explain why, including when type="number" is the wrong choice.
2. Set the correct autocomplete attribute so browsers and password managers can fill it (e.g. autocomplete="bday", "postal-code", "cc-exp").
3. Decide between a free text field with lenient parsing, an input mask, separate fields, or a picker. Explain the trade-off for this field.
4. List formats users will type (spaces, dashes, leading +, different date orders) and how to normalise them silently.
5. Define what to show as the user types and after blur (e.g. reformat "07700900123" to "07700 900123").
6. Note locale differences for my countries and how to handle them.

Output: a table (Field | type | inputmode | autocomplete | Approach | Accepted inputs | Normalised value), then example code for the two hardest fields.`,
  },
  {
    id: "multi-step-checkout-form",
    title: "Design a multi-step checkout or application form",
    category: "Forms & input",
    level: "Advanced",
    summary:
      "Plans steps, progress, saving, back navigation and error recovery for a long form that people must finish.",
    tags: ["multi-step", "checkout", "forms"],
    prompt: `Design a multi-step form flow that people can actually finish.

What the form is for: [e.g. "checkout", "loan application", "account onboarding"]
All the information needed: [list every field or paste the current form]
Constraints: [e.g. payment provider, legal disclosures, guest checkout required]
Device mix: [e.g. 70% mobile]

Please:
1. Group fields into steps by topic and decision, not by equal size. Explain the order, putting easy and low-commitment steps first.
2. Design the progress indicator: number of steps shown, labels, and whether users can jump back to completed steps.
3. Define saving behaviour: save per step, resume after leaving, what's stored and for how long, and how to handle sensitive fields.
4. Back navigation: browser Back button behaviour, URL per step or not, and never losing entered data.
5. A review step: what's summarised, inline edit links, and the final confirmation copy.
6. Errors that only appear at the end (payment declined, server validation): how to send the user to the right step with the problem highlighted.
7. Mobile specifics: keyboard types, sticky continue button, and avoiding the keyboard covering inputs.

Output: a step table (Step | Fields | Purpose | Exit criteria), a state and navigation rules list, the review screen layout as an annotated list, and an error-recovery table (Error | Where detected | Where user is sent | Message).`,
  },

  // ---------------------------------------------------------------------------
  // Accessibility
  // ---------------------------------------------------------------------------
  {
    id: "icon-toolbar-screen-reader-labels",
    title: "Write screen-reader labels for an icon-only toolbar",
    category: "Accessibility",
    level: "Beginner",
    summary:
      "Gives every icon button a clear accessible name, toggle state and tooltip, with the exact markup to use.",
    tags: ["screen reader", "aria", "icons"],
    prompt: `My toolbar uses icon-only buttons. Make it usable with a screen reader.

Toolbar: [attach a screenshot, or paste the toolbar component code]
What each icon does: [list, e.g. "B = bold, link icon = insert link, three dots = more options"]

Please:
1. Write an accessible name for each button: short, starts with a verb where it's an action, and matches the visible tooltip.
2. Identify toggle buttons (e.g. Bold) and add aria-pressed; identify menu buttons and add aria-haspopup and aria-expanded.
3. Mark decorative SVGs as aria-hidden="true" and focusable="false" so they aren't read twice.
4. Recommend whether to use aria-label or visually hidden text for this case, and why.
5. Add a visible tooltip on hover and keyboard focus, and say whether the toolbar should use role="toolbar" with arrow-key navigation.
6. Write what a screen reader should announce for 3 example buttons.

Output: a table (Icon | Accessible name | Extra attributes | Tooltip text), then the corrected markup in my stack.`,
  },
  {
    id: "keyboard-focus-order-review",
    title: "Review keyboard navigation and focus order",
    category: "Accessibility",
    level: "Intermediate",
    summary:
      "Walks a page with Tab only and lists focus order problems, traps, missing focus styles and how to fix them.",
    tags: ["keyboard", "focus", "a11y"],
    prompt: `Review this page for keyboard-only users.

Page or component: [paste the code; attach a screenshot as well if you can]
Interactive parts: [menus, modals, tabs, carousels, custom dropdowns, etc.]

Please:
1. Write out the expected Tab order as a numbered list, and compare it with the order the code will actually produce (DOM order, tabindex values, CSS reordering with flex order or grid placement).
2. Find elements that can be clicked but not reached or activated by keyboard (divs with onClick, icons without buttons), and anything focusable that shouldn't be.
3. Check focus styles: is focus always visible, does it meet 3:1 contrast against the background, and has outline been removed anywhere without a replacement? Recommend :focus-visible styles.
4. Check focus management: modals trap focus and return it on close, menus close on Escape, and focus moves sensibly after content is deleted or a route changes.
5. Check for a skip link and sensible landmarks.
6. Check custom widgets against the expected keyboard patterns (arrow keys for tabs and menus, Space and Enter for buttons).

Output: the focus order list, an issues table (Element | Problem | WCAG criterion | Fix), then code changes as diffs or snippets.`,
  },
  {
    id: "motion-and-colour-only-cues",
    title: "Remove reliance on motion and colour alone",
    category: "Accessibility",
    level: "Intermediate",
    summary:
      "Finds animations that need reduced-motion handling and places where colour is the only signal, then fixes both.",
    tags: ["reduced motion", "colour", "a11y"],
    prompt: `Check my interface for two common accessibility gaps: motion that can cause discomfort and information shown by colour alone.

Interface: [attach screenshots and/or paste the relevant CSS and components]
Animations used: [e.g. parallax, page transitions, auto-playing carousel, animated counters]

Please:
1. List every animation and classify it: essential (conveys meaning), helpful (shows a change), or decorative.
2. For each, define the prefers-reduced-motion behaviour: remove, replace with a fade, or shorten. Large movement, parallax, zooming and auto-play should be removed or made user-controlled.
3. Check anything that moves for more than 5 seconds has a pause control, and nothing flashes more than 3 times per second.
4. Find every place colour alone carries meaning: status badges, form errors, chart series, links in body text, required fields. Suggest a second cue for each (icon, text, pattern, underline).
5. Check how status colours look with the common types of colour blindness and flag pairs that become hard to tell apart.

Output: a motion table (Animation | Type | Reduced-motion behaviour), a colour-cue table (Element | Problem | Added cue), then the CSS for a global prefers-reduced-motion approach plus any component changes.`,
  },
  {
    id: "wcag-aa-component-audit",
    title: "Audit a component against WCAG 2.2 AA",
    category: "Accessibility",
    level: "Advanced",
    summary:
      "Checks a component criterion by criterion against WCAG 2.2 AA, with test steps, failures and code fixes.",
    tags: ["wcag", "audit", "a11y"],
    prompt: `Audit this component against WCAG 2.2 level AA.

Component: [paste the component code; attach a screenshot too if possible]
Where it's used: [e.g. "site-wide header with mega menu", "checkout payment form"]
Supported browsers and assistive tech: [e.g. Chrome + NVDA, Safari + VoiceOver, iOS VoiceOver]

Please:
1. Go through the WCAG 2.2 AA success criteria that apply to this component. Include the newer 2.2 criteria where relevant: Focus Not Obscured (2.4.11), Dragging Movements (2.5.7), Target Size Minimum (2.5.8), Consistent Help (3.2.6), Redundant Entry (3.3.7) and Accessible Authentication (3.3.8).
2. For each criterion mark pass, fail, or can't tell from code, and explain briefly.
3. For each failure give: the element, what goes wrong for which users, and a code fix.
4. Write manual test steps I can run with a keyboard and a screen reader to confirm the fixes, including what the screen reader should announce.
5. List what automated tools (axe, Lighthouse) would and would not catch here.

Output: a criteria table (Criterion | Result | Notes), a failures table (Element | Issue | Users affected | Fix), the code fixes, and the manual test script as a numbered list.`,
  },

  // ---------------------------------------------------------------------------
  // Design systems
  // ---------------------------------------------------------------------------
  {
    id: "document-component-api",
    title: "Document a component's API and variants",
    category: "Design systems",
    level: "Intermediate",
    summary:
      "Turns component code into clear docs: props, variants, states, do and don't usage, and accessibility notes.",
    tags: ["documentation", "components", "props"],
    prompt: `Write design system documentation for one of my components.

Component code: [paste the component source]
Screenshot of variants, if available: [attach]
Audience: [designers, developers, or both]
Doc format: [Markdown, MDX for Storybook, Notion page]

Please:
1. Write a one-paragraph overview: what the component is for and when not to use it (name the alternative component).
2. Document every prop: name, type, default, required or not, and a plain description. Flag props that look unused, confusing or overlapping.
3. Describe each variant and size with when to use it.
4. List all states (hover, focus, disabled, loading, error) and how they look.
5. Write 3-5 do and don't usage rules with short examples.
6. Add accessibility notes: keyboard behaviour, required labels, ARIA the component handles for you versus what the consumer must provide.
7. Give 3 code examples covering common use, a less common variant, and composition with another component.

Output: the finished documentation in my chosen format, with a props table (Prop | Type | Default | Description), then a separate short list of API improvements you'd suggest.`,
  },
  {
    id: "consolidate-inconsistent-components",
    title: "Consolidate inconsistent versions of a component",
    category: "Design systems",
    level: "Intermediate",
    summary:
      "Inventories the many look-alike versions of a component in your codebase and plans a single component to replace them.",
    tags: ["inventory", "consolidation", "components"],
    prompt: `My codebase has several slightly different versions of the same component. Help me consolidate them.

Component type: [e.g. cards, buttons, modals, badges]
The versions: [paste the code for each, or attach screenshots, or give file paths if you can read the repo]
Constraints: [can't break existing pages, gradual migration, etc.]

Please:
1. Inventory every version: where it's used, its visual differences (padding, radius, shadow, colours, typography) and its behaviour differences.
2. Group the differences into intentional variants (real use cases) versus accidental drift.
3. Propose a single component API that covers the intentional variants with as few props as possible.
4. Define the canonical values for each variant using tokens where possible.
5. Write a migration plan: order of replacement, how to map each old version to the new props, and how to check nothing broke visually.
6. If I'm working in Claude Code, list the files that would change.

Output: an inventory table (Version | Location | Differences | Intentional or drift), the proposed props interface, a mapping table (Old version | New usage), then the migration steps.`,
  },
  {
    id: "extract-tokens-from-css",
    title: "Extract design tokens from an existing CSS codebase",
    category: "Design systems",
    level: "Advanced",
    summary:
      "Finds every hard-coded colour, size, radius and shadow in your styles and turns them into a tidy, named token set.",
    tags: ["design tokens", "css", "refactor"],
    prompt: `My styles are full of hard-coded values. Extract a design token set from them.

Styles: [paste CSS/SCSS files, or point to the directories if you can read the repo, e.g. src/styles and src/components]
Framework: [plain CSS, Tailwind, CSS-in-JS]
Target format: [CSS custom properties, Tailwind theme, Style Dictionary JSON]

Please:
1. Collect every raw value by category: colours, font sizes, font weights, line heights, spacing, radii, shadows, z-indexes, durations and easings. Count how often each appears.
2. Cluster near-duplicates (e.g. #1f2937, #1e2937, #202938) and pick one canonical value per cluster.
3. Build two layers: primitive tokens (e.g. gray-800, space-4) and semantic tokens (e.g. color-text-primary, space-card-padding) that reference primitives.
4. Name tokens consistently and explain the naming pattern so others can extend it.
5. Map every original value to its new token, and flag values that don't fit (one-offs that may be bugs).
6. Suggest a safe rollout: which files to convert first and how to check for visual regressions.

Output: a primitive token table, a semantic token table, a replacement map (Original value | Count | Token), the tokens in my target format, and the rollout steps.`,
  },
  {
    id: "theming-token-architecture",
    title: "Plan a token architecture for multiple themes and brands",
    category: "Design systems",
    level: "Advanced",
    summary:
      "Designs a layered token structure that supports light, dark and branded themes without duplicating components.",
    tags: ["tokens", "theming", "architecture"],
    prompt: `Design a token architecture that supports several themes without forking components.

Themes needed: [e.g. light, dark, high contrast, plus two client brands]
Platforms: [web only, or web + iOS + Android]
Current tokens or styles: [paste them or describe]
Tooling: [Style Dictionary, Tokens Studio, plain CSS variables, Tailwind]

Please:
1. Propose the layers: primitives (raw palette), semantic (role-based, e.g. surface, text-muted, border-strong, action-primary) and, only if justified, component tokens.
2. Show which layer each theme overrides, and confirm components only ever reference semantic or component tokens.
3. Define a naming convention covering category, role, variant and state (e.g. color-action-primary-hover), with examples.
4. Explain how a brand theme changes only a small set of tokens and inherits the rest.
5. Cover the hard cases: charts, illustrations, shadows in dark mode, and high-contrast mode.
6. Describe the file structure and build output (e.g. one CSS file per theme switched by a data-theme attribute).
7. List rules for adding a new token, so the set doesn't grow out of control.

Output: a layer diagram as an indented list, a sample token table for 2 themes (Token | Light | Dark | Brand B), the folder structure, example output CSS, and the governance rules.`,
  },

  // ---------------------------------------------------------------------------
  // Mobile & responsive
  // ---------------------------------------------------------------------------
  {
    id: "touch-target-thumb-zone",
    title: "Review touch targets and thumb reach",
    category: "Mobile & responsive",
    level: "Beginner",
    summary:
      "Checks that tap targets are big enough and key actions sit where thumbs can reach them on a phone.",
    tags: ["touch targets", "mobile", "ergonomics"],
    prompt: `Review this mobile screen for touch target size and one-handed use.

Screen: [attach a mobile screenshot, or paste the component code with its styles]
Device it's mostly used on: [e.g. large iPhones and mid-range Android]
Main actions on this screen: [list the 1-3 most important]

Please:
1. Find every tappable element and estimate its touch area. Flag anything under 44x44 CSS px (Apple guidance) or 48x48 dp (Android), and anything under the WCAG 2.2 minimum of 24x24 px.
2. Flag targets that sit too close together (less than 8px apart), where mis-taps are likely.
3. Map the main actions onto thumb zones for one-handed use: easy (bottom centre), stretch (top corners). Say whether each main action is in a comfortable spot.
4. Suggest moves: e.g. move the primary action into a sticky bottom bar, enlarge the tap area with padding without changing the visual size, or move rare actions up into a menu.
5. Check that destructive actions aren't placed where they could be hit by accident.

Output: a table (Element | Estimated size | Problem | Fix), then CSS/Tailwind changes such as padding or min-height values.`,
  },
  {
    id: "desktop-table-to-mobile",
    title: "Turn a desktop data table into a mobile pattern",
    category: "Mobile & responsive",
    level: "Intermediate",
    summary:
      "Picks the right small-screen pattern for a wide table (cards, priority columns, master-detail) and gives you the markup.",
    tags: ["tables", "responsive", "mobile"],
    prompt: `I have a wide data table that is unusable on phones. Help me pick and build a mobile pattern.

Table: [paste the table code, or attach a screenshot and list the columns]
What users do with it on mobile: [scan for one item, compare rows, take action on a row, just check a status]
Row count: [typical and maximum]

Please:
1. Rank the columns by importance for the mobile task, and say which can be hidden, merged or moved to a detail view.
2. Compare 3-4 patterns for my case: stacked cards, priority columns with horizontal scroll, a list with a detail screen, or a collapsed row that expands. Say which wins and why.
3. Design the chosen pattern: what appears on each card or row, in what order, with what emphasis, and where row actions go.
4. Keep sorting, filtering and selection working on mobile, and explain how.
5. Keep it accessible: if cards are used, keep the data semantics (e.g. a definition list) and make sure screen readers still get labels for each value.
6. Give responsive code that keeps one data source and switches layout at a breakpoint.

Output: the column priority list, a pattern comparison table, an annotated layout of one mobile card or row, then the code (HTML/CSS or my component stack).`,
  },
  {
    id: "mobile-navigation-pattern",
    title: "Choose a mobile navigation pattern",
    category: "Mobile & responsive",
    level: "Intermediate",
    summary:
      "Compares bottom tabs, hamburger menus and other patterns against your actual sections and recommends one.",
    tags: ["navigation", "mobile", "information architecture"],
    prompt: `Help me choose the navigation pattern for the mobile version of my product.

Product: [what it is, web or native app]
All destinations: [list every top-level section and how often users visit each]
Current desktop navigation: [attach a screenshot or describe]

Please:
1. Sort destinations by frequency and importance, and find the 3-5 that deserve top-level placement.
2. Compare patterns for my case: bottom tab bar, hamburger or drawer, top tabs, a hub screen, or a hybrid (tabs plus "More"). Note discoverability, reach, and space cost for each.
3. Recommend one and explain why it fits my destinations.
4. Specify it: labels (short, no jargon), icons, active state, badge behaviour, and what happens on re-tapping the current tab.
5. Decide where secondary items go (settings, help, account) and how search is reached.
6. Note how it should behave with the on-screen keyboard open, and in landscape.

Output: a destination priority table, a pattern comparison table, the recommended structure as an indented list, and a spec list for the chosen pattern.`,
  },
  {
    id: "fluid-responsive-system",
    title: "Plan breakpoints and fluid sizing for a whole site",
    category: "Mobile & responsive",
    level: "Advanced",
    summary:
      "Sets content-driven breakpoints, fluid type and spacing with clamp(), and container query rules for components.",
    tags: ["breakpoints", "clamp", "container queries"],
    prompt: `Help me build a responsive system so I stop writing one-off media queries.

Site: [type of site and main page templates]
Current CSS approach: [paste a sample of media queries, or describe; mention Tailwind if used]
Smallest and largest screens to support: [e.g. 320px to 1920px]

Please:
1. Recommend breakpoints based on where my content breaks, not device names. Explain each one.
2. Create fluid type: clamp() values for each type step between my smallest and largest widths. Show the maths so I can adjust it.
3. Create fluid spacing: section padding and gaps that scale with clamp(), plus fixed values for small UI spacing.
4. Identify components that should respond to their container rather than the viewport (cards, sidebars, media objects) and write container query rules for them.
5. Set rules for images: srcset/sizes guidance, aspect-ratio boxes to avoid layout shift, and art direction where needed.
6. Note zoom and text-size accessibility: make sure clamp() still lets text grow when users zoom to 200%.

Output: a breakpoint table (Name | Min width | Reason), a fluid token table (Token | clamp() value), container query examples, and CSS (or Tailwind config) ready to paste.`,
  },

  // ---------------------------------------------------------------------------
  // Microcopy & UX writing
  // ---------------------------------------------------------------------------
  {
    id: "rewrite-error-messages",
    title: "Rewrite error messages so people can fix the problem",
    category: "Microcopy & UX writing",
    level: "Beginner",
    summary:
      "Turns vague or technical errors into short messages that say what happened and what to do next.",
    tags: ["errors", "microcopy", "writing"],
    prompt: `Rewrite my product's error messages so users know what happened and how to fix it.

Current messages: [paste a list, with where each one appears, or paste the code/strings file]
Product voice: [e.g. friendly and plain, formal, technical audience]

Please:
1. For each message, identify the real cause and what the user can do about it.
2. Rewrite it to: say what happened in plain words, say how to fix it or what to do next, and avoid blame ("You entered..."), jargon, error codes on their own, and vague words like "invalid" or "something went wrong".
3. Keep inline field errors under about 10 words. Page-level errors can be a short heading plus one sentence.
4. Where the user can't fix it (server down), say so, say whether their work is saved, and give a next step (retry, status page, contact support).
5. Don't use humour in errors that involve money, data loss or security.
6. Flag any message that should be prevented instead, through better defaults or constraints.

Output: a table (Where | Original | Rewrite | Notes). If I pasted a strings file, also return the updated file.`,
  },
  {
    id: "button-and-confirmation-copy",
    title: "Write clear button labels and confirmation dialogs",
    category: "Microcopy & UX writing",
    level: "Beginner",
    summary:
      "Replaces vague labels like OK and Submit with specific actions, and makes confirmation dialogs impossible to misread.",
    tags: ["buttons", "dialogs", "microcopy"],
    prompt: `Improve the button labels and confirmation dialogs in my product.

Buttons and dialogs: [paste the copy with context, attach screenshots, or paste the components]

Please:
1. Replace generic labels (OK, Submit, Yes, Continue, Click here) with the specific action, starting with a verb: "Save changes", "Send invoice", "Delete 3 files".
2. For each confirmation dialog: make the title a question naming the action and object ("Delete project 'Website redesign'?"), state the consequence in one sentence (what is lost, whether it can be undone), and label the buttons with the actions themselves, not Yes/No.
3. Make the destructive button visually distinct and never the default focus for irreversible actions.
4. Recommend where an undo option would be better than a confirmation dialog.
5. Keep labels consistent across the product (e.g. don't mix Remove, Delete and Discard for the same action) and give me a short glossary.

Output: a table (Location | Original | Rewrite), rewritten dialogs as Title / Body / Primary button / Secondary button, and the glossary of action words.`,
  },
  {
    id: "onboarding-microcopy",
    title: "Write onboarding microcopy for a new user's first session",
    category: "Microcopy & UX writing",
    level: "Intermediate",
    summary:
      "Writes welcome, setup, tooltip and empty-state copy that gets a new user to their first useful result quickly.",
    tags: ["onboarding", "microcopy", "activation"],
    prompt: `Write the onboarding copy for my product's first-run experience.

Product: [what it does, in one or two sentences]
The first useful result for a new user: [e.g. "sends their first invoice", "sees their first report"]
Onboarding steps today: [list screens or attach screenshots]
Voice: [e.g. warm and direct, no exclamation marks]

Please:
1. Write a welcome screen: a heading that names the benefit, one line on what happens next, and a clear button label.
2. For each setup step: a heading, one line explaining why the step matters to the user, field labels and helper text, and a skip option where it's safe.
3. Write empty-state copy for the main screens the user lands on, each pointing to one action.
4. Write up to 3 contextual tooltips or hints, each under 20 words, shown only when relevant, with a dismiss label.
5. Write the "first success" message, and the nudge for what to do next.
6. Keep every piece short. Cut words that don't help the user act.

Output: copy grouped by screen, each item labelled (Heading, Body, Button, Helper, Tooltip), with character counts, and a list of steps you'd recommend removing or deferring.`,
  },
  {
    id: "voice-and-tone-guide",
    title: "Create a voice and tone guide for product UI",
    category: "Microcopy & UX writing",
    level: "Advanced",
    summary:
      "Builds a practical voice and tone guide with rules, word lists and before/after examples your whole team can follow.",
    tags: ["voice", "tone", "content design"],
    prompt: `Create a voice and tone guide for the text inside my product (not marketing).

Product and audience: [describe]
Existing copy samples: [paste 15-30 real strings: buttons, errors, emails, empty states, notifications]
How we want to sound: [3 adjectives, plus what we don't want to sound like]

Please:
1. Analyse the samples: where the voice is consistent, where it drifts, and recurring problems (passive voice, jargon, inconsistent terms, overly cheerful errors).
2. Define the voice as 3-4 principles, each with what it means in practice and a short do/don't example.
3. Define how tone shifts by situation: success, neutral info, warning, error, data loss, billing, and security. Show one example each.
4. Set mechanical rules: sentence case or title case, contractions, numbers, dates, how to address the user, punctuation in buttons and headings, and when emoji is allowed (if ever).
5. Build a word list: preferred terms, banned terms with replacements, and product-specific nouns with exact spelling and capitalisation.
6. Rewrite 10 of my samples to show the guide applied.

Output: the guide as a structured document with headings, tables for the tone matrix and word list, and a before/after table for the rewrites.`,
  },

  // ---------------------------------------------------------------------------
  // Landing pages & conversion
  // ---------------------------------------------------------------------------
  {
    id: "above-the-fold-rewrite",
    title: "Rewrite the above-the-fold section of a landing page",
    category: "Landing pages & conversion",
    level: "Beginner",
    summary:
      "Rewrites your hero headline, subheadline and call to action so visitors understand the offer in seconds.",
    tags: ["hero", "copywriting", "landing page"],
    prompt: `Rewrite the top section of my landing page so a visitor gets the offer in a few seconds.

Current hero: [paste headline, subheadline, button text and any supporting line, or attach a screenshot]
Product: [what it does]
Target visitor: [who, and the problem they have]
Main differentiator: [why choose this over alternatives]
Primary action: [e.g. start free trial, book a demo]

Please:
1. Say what the current hero communicates and what's missing or unclear.
2. Write 5 headline options using different angles: the outcome, the problem, the audience, a specific number, and a direct description. Keep each under 10 words.
3. Write a subheadline for each that explains how it works or who it's for, in under 25 words.
4. Write the primary button label (verb + outcome, e.g. "Start tracking time") and a short line under it that reduces risk (e.g. "No credit card needed").
5. Recommend what visual should sit next to it: product screenshot, short demo, or illustration, and why.
6. Pick the strongest combination and explain why.

Output: a short diagnosis, a table of the 5 options (Angle | Headline | Subheadline), the chosen hero laid out as Headline / Subheadline / Button / Risk reducer / Visual.`,
  },
  {
    id: "pricing-page-layout",
    title: "Lay out a pricing page that's easy to compare",
    category: "Landing pages & conversion",
    level: "Intermediate",
    summary:
      "Structures plans, feature comparison, billing toggle and FAQs so visitors can pick a plan without second-guessing.",
    tags: ["pricing", "layout", "conversion"],
    prompt: `Design the layout of my pricing page.

Plans: [list each plan with price, limits and key features]
Billing options: [monthly, annual with discount, usage-based]
Who buys: [e.g. solo users self-serve, teams need approval, enterprise talks to sales]
Current page: [attach a screenshot or paste the code, if it exists]

Please:
1. Recommend how many plans to show up front and whether any should move to a "Contact sales" line.
2. Design each plan card: name, one-line "best for" description, price display (including how the annual discount is shown), the 3-5 features that actually differ, and the button label per plan.
3. Decide which plan to highlight and how (badge, border, position), without making the others look broken.
4. Design the billing toggle: default state, what changes when it flips, and how savings are shown.
5. Build a full comparison table below the cards: grouped features, tooltips for unclear features, and a sticky header with plan names on scroll.
6. Add trust and objection handling: FAQs (write 6), refund or cancellation policy, and logos or testimonials placement.
7. Mobile: how cards and the comparison table adapt.

Output: an annotated section-by-section layout, plan card copy for each plan, the comparison table structure, the 6 FAQs with answers, and mobile notes.`,
  },
  {
    id: "landing-page-structure-review",
    title: "Review a landing page section by section",
    category: "Landing pages & conversion",
    level: "Intermediate",
    summary:
      "Checks that each section answers the visitor's next question in order, and tells you what to cut, move or add.",
    tags: ["landing page", "structure", "persuasion"],
    prompt: `Review my landing page structure as a sequence of questions a visitor asks.

Page: [attach a full-page screenshot, paste the page copy in order, or paste the page code]
Visitor: [who they are and how they arrive, e.g. from a Google search, a LinkedIn ad, a friend's link]
Goal: [the one action that counts as success]

Please:
1. List the questions a visitor typically has, in order: what is this, is it for me, how does it work, why trust it, what does it cost, what do I do now.
2. Map each section of my page to the question it answers. Mark sections that answer nothing, answer a question too early or too late, or repeat another section.
3. Check each section for a single clear point. Suggest a one-line summary for each section that I can use as its heading.
4. Check social proof: is it specific (names, numbers, outcomes) and placed next to the claims it supports?
5. Check calls to action: placement after key sections, consistent wording, and no competing actions.
6. Propose a revised section order with what to cut, merge, move or add.

Output: a table (Section | Question answered | Problem | Action), the revised section order as a numbered list with a suggested heading for each, and the 3 changes likely to matter most.`,
  },
  {
    id: "conversion-experiment-plan",
    title: "Plan A/B tests for a landing page",
    category: "Landing pages & conversion",
    level: "Advanced",
    summary:
      "Turns page problems into ranked, testable hypotheses with variants, metrics and the traffic needed to get a real answer.",
    tags: ["a/b testing", "experiments", "cro"],
    prompt: `Help me plan conversion experiments for my landing page instead of guessing.

Page: [attach a screenshot or paste the page copy/code]
Current numbers: [monthly visitors, conversion rate on the main action, any funnel steps]
Known problems or feedback: [support questions, survey answers, heatmap or session notes]
Testing tool: [e.g. none yet, PostHog, Optimizely, a feature-flag setup]

Please:
1. Identify likely conversion blockers on the page, each linked to evidence I gave or a clear reason.
2. Write each as a hypothesis: "Because [evidence], we believe [change] will cause [effect] for [audience]. We'll know when [metric] moves by [amount]."
3. Describe the variant for each test concretely (exact copy or layout change), and keep each test to one main change.
4. Score each with ICE or PIE (impact, confidence, ease) and rank them.
5. For the top 3, estimate the sample size and test duration needed with my traffic to detect the expected change at 95% confidence and 80% power. Show the inputs you used. If my traffic is too low, say so and suggest alternatives (bigger changes, testing upstream steps, qualitative research).
6. List guardrail metrics to watch so a "win" doesn't hurt something else.

Output: a ranked hypothesis table (Hypothesis | Variant | Primary metric | Score), sample size estimates for the top 3, and the guardrail list.`,
  },

  // ---------------------------------------------------------------------------
  // Dashboards & data
  // ---------------------------------------------------------------------------
  {
    id: "choose-chart-types",
    title: "Choose the right chart type for my data",
    category: "Dashboards & data",
    level: "Beginner",
    summary:
      "Matches each question your data needs to answer with the clearest chart, and says what to avoid.",
    tags: ["charts", "data viz", "dashboards"],
    prompt: `Help me choose chart types for my data.

The data: [describe the fields, or paste a sample of 10-20 rows as CSV]
Questions people need answered: [e.g. "Are sales growing?", "Which region is underperforming?", "How are response times distributed?"]
Audience: [executives glancing, analysts digging, customers in-app]

Please:
1. For each question, name the type of comparison: change over time, ranking, part-to-whole, distribution, relationship, or single value against a target.
2. Recommend a chart for each and explain why in one line (e.g. "horizontal bar: long category names and easy ranking").
3. Say what not to use and why (e.g. pie charts with more than 4 slices, dual-axis charts, 3D).
4. Give specific settings: sort order, whether the y-axis should start at zero, how many series is too many, and where to label directly instead of using a legend.
5. Suggest colour use: one highlight colour for what matters and greys for context, with a colour-blind safe palette if several series are needed.
6. Suggest when a plain number or table beats any chart.

Output: a table (Question | Comparison type | Chart | Settings | Avoid), then a short list of colour and labelling rules.`,
  },
  {
    id: "kpi-card-design",
    title: "Design KPI cards that show what changed",
    category: "Dashboards & data",
    level: "Intermediate",
    summary:
      "Specifies KPI tiles with value, comparison, trend and context so people can tell good from bad at a glance.",
    tags: ["kpi", "metrics", "cards"],
    prompt: `Design the KPI cards at the top of my dashboard.

Metrics: [list each metric, its unit, and whether up is good or bad]
Comparison available: [previous period, same period last year, target]
Current design: [attach a screenshot or paste the component code]
Tech: [React + Tailwind, charting library, etc.]

Please:
1. Define the card anatomy: label, main value, comparison (absolute and percentage), period, optional sparkline, and status. Say what is essential and what is optional.
2. Set number formatting rules: abbreviations (12.4k, 1.2M), decimals per unit, currency, percentages, and how to show "no data" versus zero.
3. Define the change indicator: arrow plus colour plus sign, with colour based on whether the change is good or bad for that metric, not just up or down. Include a non-colour cue.
4. Decide when a sparkline helps and how to keep it honest (consistent time range, no misleading axis).
5. Order the cards by importance and cap how many appear in the first row.
6. Define loading, error and stale-data states, plus a "last updated" indicator.
7. Write the accessible text a screen reader should announce for one card.

Output: an anatomy list, a formatting rules table, a state table, then the card component code with props for value, comparison, direction and goodWhen ("up" or "down").`,
  },
  {
    id: "dense-data-table-design",
    title: "Design a dense data table for power users",
    category: "Dashboards & data",
    level: "Intermediate",
    summary:
      "Specifies alignment, density, sorting, filtering, selection and bulk actions for a table people work in all day.",
    tags: ["tables", "density", "data"],
    prompt: `Design a data table for people who use it all day.

Data: [list columns with their types, e.g. text, number, date, status, user]
Typical size: [rows per page and total rows]
What users do: [scan, sort, filter, edit inline, bulk actions, export]
Current table: [attach a screenshot or paste the component code]

Please:
1. Set alignment rules: text left, numbers right with tabular figures, dates in one consistent format, status as a badge with text.
2. Offer density options (compact, default, comfortable) with exact row heights and cell padding.
3. Design sorting and filtering: which columns are sortable, how the active sort is shown, filter UI (column filters versus a filter bar), and how active filters are shown and cleared.
4. Design selection and bulk actions: checkbox behaviour, select all on page versus all results, and where the bulk action bar appears.
5. Handle long content: truncation with tooltip, column resizing, a sticky header and first column.
6. Plan for performance with large datasets (pagination versus virtual scrolling) and say which fits my case.
7. Keyboard and screen reader support: proper table semantics, aria-sort, and focus handling for row actions.

Output: a column spec table (Column | Type | Alignment | Width | Sortable | Format), a density table with values, an annotated interaction list, then CSS/Tailwind for the table styles.`,
  },
  {
    id: "dashboard-information-architecture",
    title: "Plan the information architecture of a dashboard",
    category: "Dashboards & data",
    level: "Advanced",
    summary:
      "Works out who the dashboard is for, which decisions it supports and how metrics are grouped, before any chart is drawn.",
    tags: ["information architecture", "dashboards", "metrics"],
    prompt: `Help me plan the information architecture of a dashboard before I design any charts.

Product and data available: [describe the product and list the metrics or tables you have]
Who will use it: [list roles, e.g. founder, support lead, account manager]
Decisions they make: [e.g. "which accounts need attention this week", "is the new feature being used"]
Current dashboard, if any: [attach a screenshot or describe]

Please:
1. For each role, list the top 3 questions they need answered and how often they check (daily, weekly, monthly).
2. Decide whether one dashboard serves everyone or whether it should split into views per role or per question. Justify it.
3. Group metrics into sections by question, not by data source. Put the most decision-relevant section first.
4. Define the levels of detail: overview (KPIs), breakdown (charts by segment), and detail (tables of records), and how users drill from one to the next.
5. Define global controls: date range, comparison period, filters (segment, region, plan), and which sections they apply to.
6. Cut metrics that don't support any listed decision, and say why.
7. Sketch the layout as a wireframe in text: rows, column spans and what goes in each slot.

Output: a role and question table, the section structure as an indented list, the drill-down path, a global controls list, a "cut" list with reasons, and the text wireframe.`,
  },
];
