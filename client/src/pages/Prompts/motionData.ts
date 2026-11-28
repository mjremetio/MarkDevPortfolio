/** Motion presets for the Motion library (CC0). No React or CSS, so the build config can count them. */

export type MotionCat = "Entrances" | "Attention" | "Hover & press" | "Loading" | "Feedback" | "Text" | "Transitions";
export const MOTION_CATS: MotionCat[] = ["Entrances", "Attention", "Hover & press", "Loading", "Feedback", "Text", "Transitions"];

export type Demo =
  | "box"
  | "list"
  | "button"
  | "link"
  | "card"
  | "spinner"
  | "dots"
  | "skeleton"
  | "bar"
  | "toast"
  | "check"
  | "badge"
  | "text"
  | "letters"
  | "marquee"
  | "modal"
  | "drawer"
  | "accordion";

export interface Motion {
  id: string; // also the CSS class: .mo-<id>
  name: string;
  cat: MotionCat;
  use: string; // when to use it
  timing: string; // duration + easing, for the prompt
  trigger: "load" | "loop" | "hover";
  demo: Demo;
  reduced: string; // reduced-motion fallback
  css: string;
}

export const EASE_OUT = "cubic-bezier(0.2, 0.7, 0.2, 1)";
export const SPRING = "cubic-bezier(0.34, 1.56, 0.64, 1)";

export const REDUCE = (sel: string) => `@media (prefers-reduced-motion: reduce) {\n  ${sel} { animation: none; }\n}`;

export const MOTIONS: Motion[] = [
  // ── entrances ──
  {
    id: "fade-up",
    name: "Fade up",
    cat: "Entrances",
    use: "Content appearing on load or scroll: headings, cards, sections.",
    timing: `600ms, ${EASE_OUT}`,
    trigger: "load",
    demo: "box",
    reduced: "show it instantly with no movement",
    css: `@keyframes mo-fade-up {
  from { opacity: 0; transform: translateY(16px); }
}
.mo-fade-up { animation: mo-fade-up 600ms ${EASE_OUT} both; }
${REDUCE(".mo-fade-up")}`,
  },
  {
    id: "scale-in",
    name: "Scale in",
    cat: "Entrances",
    use: "Popovers, menus and images that should grow out of their spot.",
    timing: "350ms, ease-out",
    trigger: "load",
    demo: "box",
    reduced: "fade only, no scaling",
    css: `@keyframes mo-scale-in {
  from { opacity: 0; transform: scale(0.92); }
}
.mo-scale-in { animation: mo-scale-in 350ms ease-out both; transform-origin: center; }
${REDUCE(".mo-scale-in")}`,
  },
  {
    id: "pop-in",
    name: "Pop in (spring)",
    cat: "Entrances",
    use: "Playful moments: a new badge, a like, a sticker landing.",
    timing: `500ms, spring overshoot ${SPRING}`,
    trigger: "load",
    demo: "box",
    reduced: "appear instantly",
    css: `@keyframes mo-pop-in {
  0% { opacity: 0; transform: scale(0.6); }
  60% { opacity: 1; transform: scale(1.06); }
  100% { transform: scale(1); }
}
.mo-pop-in { animation: mo-pop-in 500ms ${SPRING} both; }
${REDUCE(".mo-pop-in")}`,
  },
  {
    id: "slide-in",
    name: "Slide in",
    cat: "Entrances",
    use: "Side content, next steps in a flow, items entering from an edge.",
    timing: `500ms, ${EASE_OUT}`,
    trigger: "load",
    demo: "box",
    reduced: "fade in without sliding",
    css: `@keyframes mo-slide-in {
  from { opacity: 0; transform: translateX(40px); }
}
.mo-slide-in { animation: mo-slide-in 500ms ${EASE_OUT} both; }
${REDUCE(".mo-slide-in")}`,
  },
  {
    id: "blur-in",
    name: "Blur in",
    cat: "Entrances",
    use: "Hero images and headlines that should feel soft and premium.",
    timing: "700ms, ease-out",
    trigger: "load",
    demo: "box",
    reduced: "fade in without blur or scale",
    css: `@keyframes mo-blur-in {
  from { opacity: 0; filter: blur(12px); transform: scale(1.04); }
}
.mo-blur-in { animation: mo-blur-in 700ms ease-out both; }
${REDUCE(".mo-blur-in")}`,
  },
  {
    id: "clip-reveal",
    name: "Wipe reveal",
    cat: "Entrances",
    use: "Images and headings revealed left to right, editorial style.",
    timing: "800ms, cubic-bezier(0.65, 0, 0.35, 1)",
    trigger: "load",
    demo: "box",
    reduced: "show it fully with no wipe",
    css: `@keyframes mo-clip-reveal {
  from { clip-path: inset(0 100% 0 0); }
  to { clip-path: inset(0 0 0 0); }
}
.mo-clip-reveal { animation: mo-clip-reveal 800ms cubic-bezier(0.65, 0, 0.35, 1) both; }
${REDUCE(".mo-clip-reveal")}`,
  },
  {
    id: "flip-in",
    name: "Flip down",
    cat: "Entrances",
    use: "Dropdowns and notifications that unfold from the top edge.",
    timing: `550ms, ${EASE_OUT}`,
    trigger: "load",
    demo: "box",
    reduced: "fade in only",
    css: `@keyframes mo-flip-in {
  from { opacity: 0; transform: perspective(600px) rotateX(-80deg); }
}
.mo-flip-in { animation: mo-flip-in 550ms ${EASE_OUT} both; transform-origin: top center; }
${REDUCE(".mo-flip-in")}`,
  },
  {
    id: "stagger",
    name: "Staggered list",
    cat: "Entrances",
    use: "Lists, grids and nav items entering one after another.",
    timing: `500ms each, 70ms apart, ${EASE_OUT}`,
    trigger: "load",
    demo: "list",
    reduced: "show all items at once",
    css: `@keyframes mo-stagger {
  from { opacity: 0; transform: translateY(12px); }
}
.mo-stagger > * { animation: mo-stagger 500ms ${EASE_OUT} both; }
.mo-stagger > :nth-child(2) { animation-delay: 70ms; }
.mo-stagger > :nth-child(3) { animation-delay: 140ms; }
.mo-stagger > :nth-child(4) { animation-delay: 210ms; }
${REDUCE(".mo-stagger > *")}`,
  },
  // ── attention ──
  {
    id: "pulse",
    name: "Pulse",
    cat: "Attention",
    use: "A gentle nudge on a call to action or a live indicator.",
    timing: "1.6s loop, ease-in-out",
    trigger: "loop",
    demo: "box",
    reduced: "no pulse; keep it static",
    css: `@keyframes mo-pulse {
  50% { transform: scale(1.06); }
}
.mo-pulse { animation: mo-pulse 1.6s ease-in-out infinite; }
${REDUCE(".mo-pulse")}`,
  },
  {
    id: "ping",
    name: "Ping ring",
    cat: "Attention",
    use: "New-message dots, recording indicators, map markers.",
    timing: "1.4s loop, ease-out",
    trigger: "loop",
    demo: "box",
    reduced: "a static ring",
    css: `@keyframes mo-ping {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent, #e5480f) 60%, transparent); }
  100% { box-shadow: 0 0 0 18px transparent; }
}
.mo-ping { animation: mo-ping 1.4s ease-out infinite; }
${REDUCE(".mo-ping")}`,
  },
  {
    id: "wiggle",
    name: "Wiggle",
    cat: "Attention",
    use: "Draw the eye to an icon (a bell, a cart) without being loud.",
    timing: "2.4s loop, moves in the first 25%",
    trigger: "loop",
    demo: "box",
    reduced: "no wiggle",
    css: `@keyframes mo-wiggle {
  0%, 25%, 100% { transform: rotate(0); }
  5% { transform: rotate(-8deg); }
  10% { transform: rotate(7deg); }
  15% { transform: rotate(-5deg); }
  20% { transform: rotate(3deg); }
}
.mo-wiggle { animation: mo-wiggle 2.4s ease-in-out infinite; transform-origin: 50% 20%; }
${REDUCE(".mo-wiggle")}`,
  },
  {
    id: "bounce",
    name: "Bounce",
    cat: "Attention",
    use: "Scroll-down hints and playful icons.",
    timing: "1.2s loop",
    trigger: "loop",
    demo: "box",
    reduced: "no bounce",
    css: `@keyframes mo-bounce {
  0%, 100% { transform: translateY(0); animation-timing-function: cubic-bezier(0.3, 0, 0.7, 0.2); }
  50% { transform: translateY(-18px); animation-timing-function: cubic-bezier(0.3, 0.8, 0.7, 1); }
}
.mo-bounce { animation: mo-bounce 1.2s infinite; }
${REDUCE(".mo-bounce")}`,
  },
  {
    id: "heartbeat",
    name: "Heartbeat",
    cat: "Attention",
    use: "Likes and favourites; a double beat then rest.",
    timing: "1.3s loop",
    trigger: "loop",
    demo: "box",
    reduced: "no beat",
    css: `@keyframes mo-heartbeat {
  0%, 40%, 100% { transform: scale(1); }
  10%, 30% { transform: scale(1.12); }
  20% { transform: scale(0.98); }
}
.mo-heartbeat { animation: mo-heartbeat 1.3s ease-in-out infinite; }
${REDUCE(".mo-heartbeat")}`,
  },
  // ── hover & press ──
  {
    id: "lift",
    name: "Hover lift",
    cat: "Hover & press",
    use: "Clickable cards: rises slightly with a deeper shadow.",
    timing: "200ms, ease-out",
    trigger: "hover",
    demo: "card",
    reduced: "keep the shadow change, drop the movement",
    css: `.mo-lift {
  transition: transform 200ms ease-out, box-shadow 200ms ease-out;
}
.mo-lift:hover {
  transform: translateY(-4px);
  box-shadow: 0 14px 30px -12px rgba(0, 0, 0, 0.35);
}
@media (prefers-reduced-motion: reduce) {
  .mo-lift:hover { transform: none; }
}`,
  },
  {
    id: "press",
    name: "Press down",
    cat: "Hover & press",
    use: "Buttons that feel physical when clicked or tapped.",
    timing: "120ms, ease-out",
    trigger: "hover",
    demo: "button",
    reduced: "colour change only",
    css: `.mo-press { transition: transform 120ms ease-out; }
.mo-press:hover { transform: translateY(-1px); }
.mo-press:active { transform: scale(0.96); }
@media (prefers-reduced-motion: reduce) {
  .mo-press, .mo-press:hover, .mo-press:active { transform: none; }
}`,
  },
  {
    id: "underline",
    name: "Underline grow",
    cat: "Hover & press",
    use: "Text links and nav items.",
    timing: `300ms, ${EASE_OUT}`,
    trigger: "hover",
    demo: "link",
    reduced: "show the underline instantly",
    css: `.mo-underline { position: relative; text-decoration: none; }
.mo-underline::after {
  content: "";
  position: absolute;
  left: 0; right: 0; bottom: -2px;
  height: 2px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 300ms ${EASE_OUT};
}
.mo-underline:hover::after,
.mo-underline:focus-visible::after { transform: scaleX(1); }
@media (prefers-reduced-motion: reduce) {
  .mo-underline::after { transition: none; }
}`,
  },
  {
    id: "shine",
    name: "Shine sweep",
    cat: "Hover & press",
    use: "Primary buttons and premium badges.",
    timing: "700ms, ease",
    trigger: "hover",
    demo: "button",
    reduced: "no sweep",
    css: `.mo-shine { position: relative; overflow: hidden; }
.mo-shine::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 30%, rgba(255, 255, 255, 0.45) 50%, transparent 70%);
  transform: translateX(-100%);
}
.mo-shine:hover::after { transform: translateX(100%); transition: transform 700ms ease; }
@media (prefers-reduced-motion: reduce) {
  .mo-shine::after { display: none; }
}`,
  },
  {
    id: "nudge",
    name: "Arrow nudge",
    cat: "Hover & press",
    use: "'Next', 'Read more' and CTA buttons with an arrow.",
    timing: `250ms, ${EASE_OUT}`,
    trigger: "hover",
    demo: "button",
    reduced: "arrow stays put",
    css: `.mo-nudge .arrow { display: inline-block; transition: transform 250ms ${EASE_OUT}; }
.mo-nudge:hover .arrow { transform: translateX(4px); }
@media (prefers-reduced-motion: reduce) {
  .mo-nudge:hover .arrow { transform: none; }
}`,
  },
  {
    id: "tilt",
    name: "3D tilt",
    cat: "Hover & press",
    use: "Product shots and feature cards with depth.",
    timing: `400ms, ${EASE_OUT}`,
    trigger: "hover",
    demo: "card",
    reduced: "no tilt",
    css: `.mo-tilt { transition: transform 400ms ${EASE_OUT}; transform: perspective(700px); }
.mo-tilt:hover { transform: perspective(700px) rotateX(8deg) rotateY(-12deg) scale(1.03); }
@media (prefers-reduced-motion: reduce) {
  .mo-tilt:hover { transform: none; }
}`,
  },
  {
    id: "fill",
    name: "Fill sweep",
    cat: "Hover & press",
    use: "Outline buttons that fill with colour on hover.",
    timing: "350ms, ease",
    trigger: "hover",
    demo: "button",
    reduced: "instant colour change",
    css: `.mo-fill {
  background: linear-gradient(var(--accent, #e5480f), var(--accent, #e5480f)) no-repeat left / 0% 100%;
  transition: background-size 350ms ease, color 350ms ease;
}
.mo-fill:hover { background-size: 100% 100%; color: #fff; }
@media (prefers-reduced-motion: reduce) {
  .mo-fill { transition: none; }
}`,
  },
  // ── loading ──
  {
    id: "spinner",
    name: "Spinner",
    cat: "Loading",
    use: "Short waits under ~2 seconds, inside buttons or small areas.",
    timing: "800ms loop, linear",
    trigger: "loop",
    demo: "spinner",
    reduced: "slow the spin to 2s rather than removing it, so the wait is still visible",
    css: `@keyframes mo-spin { to { transform: rotate(360deg); } }
.mo-spinner {
  width: 36px; height: 36px;
  border: 4px solid color-mix(in srgb, currentColor 15%, transparent);
  border-top-color: var(--accent, #e5480f);
  border-radius: 50%;
  animation: mo-spin 800ms linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .mo-spinner { animation-duration: 2s; }
}`,
  },
  {
    id: "dots",
    name: "Bouncing dots",
    cat: "Loading",
    use: "Chat 'typing' indicators and AI responses being generated.",
    timing: "1s loop, 150ms apart",
    trigger: "loop",
    demo: "dots",
    reduced: "dots fade instead of bouncing",
    css: `@keyframes mo-dots { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-8px); } }
.mo-dots { display: inline-flex; gap: 6px; }
.mo-dots > span {
  width: 9px; height: 9px; border-radius: 50%;
  background: var(--accent, #e5480f);
  animation: mo-dots 1s ease-in-out infinite;
}
.mo-dots > span:nth-child(2) { animation-delay: 150ms; }
.mo-dots > span:nth-child(3) { animation-delay: 300ms; }
${REDUCE(".mo-dots > span")}`,
  },
  {
    id: "shimmer",
    name: "Skeleton shimmer",
    cat: "Loading",
    use: "Placeholders that match the shape of content that is loading.",
    timing: "1.4s loop, linear",
    trigger: "loop",
    demo: "skeleton",
    reduced: "static grey placeholders",
    css: `@keyframes mo-shimmer { to { background-position: -200% 0; } }
.mo-shimmer > * {
  border-radius: 6px;
  background: linear-gradient(90deg, #e7e5df 25%, #f5f4f0 50%, #e7e5df 75%) 0 0 / 200% 100%;
  animation: mo-shimmer 1.4s linear infinite;
}
${REDUCE(".mo-shimmer > *")}`,
  },
  {
    id: "progress",
    name: "Indeterminate bar",
    cat: "Loading",
    use: "Page loads and uploads when progress is unknown.",
    timing: "1.3s loop, ease-in-out",
    trigger: "loop",
    demo: "bar",
    reduced: "a slow, steady pulse of the bar's opacity",
    css: `@keyframes mo-progress {
  0% { transform: translateX(-100%) scaleX(0.4); }
  50% { transform: translateX(20%) scaleX(0.6); }
  100% { transform: translateX(100%) scaleX(0.4); }
}
.mo-progress { height: 4px; overflow: hidden; border-radius: 4px; background: color-mix(in srgb, currentColor 12%, transparent); }
.mo-progress::before {
  content: ""; display: block; height: 100%;
  background: var(--accent, #e5480f);
  animation: mo-progress 1.3s ease-in-out infinite;
}
${REDUCE(".mo-progress::before")}`,
  },
  {
    id: "breathe",
    name: "Breathing placeholder",
    cat: "Loading",
    use: "Image and avatar placeholders while media loads.",
    timing: "1.8s loop, ease-in-out",
    trigger: "loop",
    demo: "box",
    reduced: "static",
    css: `@keyframes mo-breathe { 50% { opacity: 0.45; } }
.mo-breathe { animation: mo-breathe 1.8s ease-in-out infinite; }
${REDUCE(".mo-breathe")}`,
  },
  // ── feedback ──
  {
    id: "shake",
    name: "Error shake",
    cat: "Feedback",
    use: "A wrong password or invalid field: a quick no.",
    timing: "450ms, ease-in-out",
    trigger: "load",
    demo: "box",
    reduced: "flash a red outline instead of moving",
    css: `@keyframes mo-shake {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-8px); }
  40%, 80% { transform: translateX(8px); }
}
.mo-shake { animation: mo-shake 450ms ease-in-out; }
${REDUCE(".mo-shake")}`,
  },
  {
    id: "toast",
    name: "Toast slide up",
    cat: "Feedback",
    use: "Saved, copied and undo messages at the bottom of the screen.",
    timing: `450ms, spring ${SPRING}`,
    trigger: "load",
    demo: "toast",
    reduced: "fade in in place",
    css: `@keyframes mo-toast {
  from { opacity: 0; transform: translateY(24px) scale(0.96); }
}
.mo-toast { animation: mo-toast 450ms ${SPRING} both; }
${REDUCE(".mo-toast")}`,
  },
  {
    id: "check",
    name: "Check draw",
    cat: "Feedback",
    use: "Success after a form submit, payment or upload.",
    timing: "circle 400ms, then tick 350ms, ease-out",
    trigger: "load",
    demo: "check",
    reduced: "show the finished tick",
    css: `@keyframes mo-check-draw { to { stroke-dashoffset: 0; } }
@keyframes mo-check-pop { from { transform: scale(0.6); opacity: 0; } }
.mo-check { animation: mo-check-pop 400ms ${SPRING} both; }
.mo-check path {
  stroke-dasharray: 40;
  stroke-dashoffset: 40;
  animation: mo-check-draw 350ms ease-out 300ms forwards;
}
@media (prefers-reduced-motion: reduce) {
  .mo-check { animation: none; }
  .mo-check path { animation: none; stroke-dashoffset: 0; }
}`,
  },
  {
    id: "bump",
    name: "Badge bump",
    cat: "Feedback",
    use: "Cart counts and notification badges when the number changes.",
    timing: `400ms, ${SPRING}`,
    trigger: "load",
    demo: "badge",
    reduced: "update the number with no bump",
    css: `@keyframes mo-bump {
  30% { transform: scale(1.35); }
}
.mo-bump { animation: mo-bump 400ms ${SPRING}; }
${REDUCE(".mo-bump")}`,
  },
  {
    id: "ripple",
    name: "Ripple",
    cat: "Feedback",
    use: "Tap feedback on buttons and list rows (Material style).",
    timing: "700ms, ease-out",
    trigger: "loop",
    demo: "button",
    reduced: "a quick background tint instead of the ripple",
    css: `@keyframes mo-ripple {
  from { transform: translate(-50%, -50%) scale(0); opacity: 0.45; }
  to { transform: translate(-50%, -50%) scale(4); opacity: 0; }
}
.mo-ripple { position: relative; overflow: hidden; }
.mo-ripple::after {
  content: "";
  position: absolute; left: 50%; top: 50%;
  width: 40px; height: 40px; border-radius: 50%;
  background: currentColor;
  animation: mo-ripple 1.4s ease-out infinite;
}
${REDUCE(".mo-ripple::after")}`,
  },
  // ── text ──
  {
    id: "typewriter",
    name: "Typewriter",
    cat: "Text",
    use: "Short hero lines and terminal-style intros (one line only).",
    timing: "2s with 18 steps, blinking caret",
    trigger: "loop",
    demo: "text",
    reduced: "show the full line with a static caret",
    css: `@keyframes mo-type { from { width: 0; } }
@keyframes mo-caret { 50% { border-color: transparent; } }
.mo-typewriter {
  width: 18ch;
  white-space: nowrap;
  overflow: hidden;
  border-right: 2px solid currentColor;
  font-family: ui-monospace, monospace;
  animation: mo-type 2s steps(18) infinite alternate, mo-caret 0.8s step-end infinite;
}
${REDUCE(".mo-typewriter")}`,
  },
  {
    id: "letters",
    name: "Letter rise",
    cat: "Text",
    use: "Big display headings: letters rise in one by one.",
    timing: `500ms each, 40ms apart, ${EASE_OUT}`,
    trigger: "load",
    demo: "letters",
    reduced: "show the word at once",
    css: `@keyframes mo-letter {
  from { opacity: 0; transform: translateY(0.6em); }
}
.mo-letters span { display: inline-block; animation: mo-letter 500ms ${EASE_OUT} both; }
/* set --i on each letter: style="--i: 0", "--i: 1" … */
.mo-letters span { animation-delay: calc(var(--i, 0) * 40ms); }
${REDUCE(".mo-letters span")}`,
  },
  {
    id: "gradient-text",
    name: "Gradient shift",
    cat: "Text",
    use: "One highlighted word in a heading.",
    timing: "4s loop, linear",
    trigger: "loop",
    demo: "text",
    reduced: "a static gradient",
    css: `@keyframes mo-gradient { to { background-position: 200% center; } }
.mo-gradient-text {
  background: linear-gradient(90deg, var(--accent, #e5480f), #8b5cf6, #0ea5e9, var(--accent, #e5480f)) 0 center / 200% auto;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: mo-gradient 4s linear infinite;
}
${REDUCE(".mo-gradient-text")}`,
  },
  {
    id: "marquee",
    name: "Marquee",
    cat: "Text",
    use: "Logo strips and ticker lines. Duplicate the content once.",
    timing: "12s loop, linear",
    trigger: "loop",
    demo: "marquee",
    reduced: "stop scrolling and let the row scroll by hand",
    css: `@keyframes mo-marquee { to { transform: translateX(-50%); } }
.mo-marquee { overflow: hidden; }
.mo-marquee > div { display: flex; width: max-content; gap: 2rem; animation: mo-marquee 12s linear infinite; }
.mo-marquee:hover > div { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .mo-marquee { overflow-x: auto; }
  .mo-marquee > div { animation: none; }
}`,
  },
  // ── transitions ──
  {
    id: "modal",
    name: "Modal zoom",
    cat: "Transitions",
    use: "Dialogs: backdrop fades while the panel scales up a little.",
    timing: `backdrop 200ms; panel 300ms, ${EASE_OUT}`,
    trigger: "load",
    demo: "modal",
    reduced: "fade both in with no scaling",
    css: `@keyframes mo-backdrop { from { opacity: 0; } }
@keyframes mo-modal { from { opacity: 0; transform: translateY(8px) scale(0.96); } }
.mo-modal-backdrop { animation: mo-backdrop 200ms ease-out both; }
.mo-modal { animation: mo-modal 300ms ${EASE_OUT} 60ms both; }
@media (prefers-reduced-motion: reduce) {
  .mo-modal { animation-name: mo-backdrop; }
}`,
  },
  {
    id: "drawer",
    name: "Drawer slide",
    cat: "Transitions",
    use: "Side panels, carts and mobile menus.",
    timing: "380ms, cubic-bezier(0.32, 0.72, 0, 1)",
    trigger: "load",
    demo: "drawer",
    reduced: "fade the panel in place",
    css: `@keyframes mo-drawer { from { transform: translateX(100%); } }
.mo-drawer { animation: mo-drawer 380ms cubic-bezier(0.32, 0.72, 0, 1) both; }
${REDUCE(".mo-drawer")}`,
  },
  {
    id: "accordion",
    name: "Accordion expand",
    cat: "Transitions",
    use: "FAQs and expandable rows, animating to the content's real height.",
    timing: `400ms, ${EASE_OUT}`,
    trigger: "load",
    demo: "accordion",
    reduced: "open instantly",
    css: `/* the grid-rows trick animates to auto height; toggle .open in JS */
@keyframes mo-accordion { from { grid-template-rows: 0fr; } to { grid-template-rows: 1fr; } }
.mo-accordion { display: grid; animation: mo-accordion 400ms ${EASE_OUT} both; }
.mo-accordion > div { overflow: hidden; }
${REDUCE(".mo-accordion")}`,
  },
];
