/**
 * Follow-up prompts for the problems that show up after a first code-rendered
 * video (HTML/canvas/Three.js → MP4). Written for this site.
 */

export type FixGroup = "Story & structure" | "Audio" | "Motion & timing" | "Text & captions" | "Look & framing" | "Export & render";

export interface FixPrompt {
  id: string;
  group: FixGroup;
  problem: string;
  cause: string;
  prompt: string;
}

export const FIX_GROUPS: FixGroup[] = ["Story & structure", "Audio", "Motion & timing", "Text & captions", "Look & framing", "Export & render"];

export const FIX_PROMPTS: FixPrompt[] = [
  // ── Audio ──
  {
    id: "voice-drift",
    group: "Audio",
    problem: "Visuals slowly fall out of sync with the voiceover",
    cause: "Scene lengths were guessed from the script, not measured from the recording.",
    prompt:
      "The visuals drift away from my voiceover as the video goes on. Generate word-level timestamps for the final audio file and rebuild the timeline from them: every scene change, title and highlight should key off the exact word it belongs to. Leave the audio itself untouched. When you're done, export one still at the first, middle and last cue word and tell me the timestamp of each so I can check they line up.",
  },
  {
    id: "music-too-loud",
    group: "Audio",
    problem: "Background music buries the voice",
    cause: "The music sits at one fixed level for the whole video.",
    prompt:
      "The music competes with my voice. Lower the music bed well under the voice (start around 18 dB below), add sidechain-style ducking so it dips further whenever I'm speaking, and recover it in the gaps. Normalise the final mix for social platforms: about -14 LUFS integrated, true peak no higher than -1 dBTP. Report the measured loudness before and after.",
  },
  {
    id: "clipped-words",
    group: "Audio",
    problem: "The last word gets chopped at cuts",
    cause: "Edits were snapped to rounded times instead of real word boundaries.",
    prompt:
      "Some cuts clip the end of a word. Using word timestamps, check every cut point: it must fall in the silence after a word finishes and before the next begins. Move any cut that doesn't, list each one with old and new time, and render a short clip around each fixed cut so I can listen.",
  },
  {
    id: "dead-air",
    group: "Audio",
    problem: "Long pauses make it drag",
    cause: "The recording went in unedited, gaps and all.",
    prompt:
      "The pacing drags. Find silences longer than roughly 0.4 s between words and trim them to around 0.2 s, shifting the visuals with the audio so nothing goes out of sync. Keep pauses that are obviously intentional, such as after a question or right before a reveal, and list the ones you kept and why.",
  },
  {
    id: "no-sfx",
    group: "Audio",
    problem: "It feels unfinished without sound effects",
    cause: "Without audio cues, transitions and UI moments have no weight.",
    prompt:
      "Add a light sound-design pass: a short whoosh on scene transitions, subtle clicks or pops as UI elements land, and one bigger hit on the key moment. Mix every effect a few dB under the voice so no word is masked. Only use sounds with a clear licence (CC0 is ideal) and give me a list of each sound, its timestamp and its source.",
  },
  // ── Motion & timing ──
  {
    id: "choppy",
    group: "Motion & timing",
    problem: "Animation stutters or looks choppy",
    cause: "Each frame forces layout or blur recalculation, or capture timing slips.",
    prompt:
      "Parts of the render stutter. Switch every animation to transform and opacity only (no width, height, top, left or animated blur on large elements), drive time from the frame number rather than the wall clock, and render at a steady 60 fps. Then export consecutive frames around each stutter and confirm the motion advances evenly.",
  },
  {
    id: "blank-frame",
    group: "Motion & timing",
    problem: "A black or empty frame flashes between scenes",
    cause: "Scene timings leave a one-frame gap at the boundary.",
    prompt:
      "Some transitions flash an empty frame. Audit every scene boundary: the incoming scene should already be drawn before the outgoing one disappears, with a few frames of overlap. Dump the frames on either side of each cut and list the frame numbers you checked.",
  },
  {
    id: "flash",
    group: "Motion & timing",
    problem: "Elements blink on screen for a split second",
    cause: "Outgoing elements aren't cleared before the next transition plays.",
    prompt:
      "Hunt down anything that blinks in and out. Scrub each transition frame by frame, and for every element on screen under roughly one second, either remove it or hold it long enough to read. Also tighten any shot that keeps running after its point has landed.",
  },
  {
    id: "loop-seam",
    group: "Motion & timing",
    problem: "The loop has a visible jump at the end",
    cause: "The last frame doesn't match the first.",
    prompt:
      "This is meant to loop seamlessly but there's a jump where it restarts. Make the final frame lead exactly into the first: same positions, colours and camera, with any continuous motion completing a whole cycle. Export the last two and first two frames side by side so I can see the seam is gone.",
  },
  // ── Text & captions ──
  {
    id: "small-text",
    group: "Text & captions",
    problem: "Text is unreadable on a phone",
    cause: "Type was sized while previewing on a large monitor.",
    prompt:
      "Check readability at phone scale. Assume a 1080 px wide frame: no headline under ~96 px, no supporting text under ~48 px, and nothing important in the strips that platform buttons and captions cover (for vertical video, the bottom ~20% and the right edge). Resize what fails, then send me a still of the most text-heavy scene.",
  },
  {
    id: "caption-overlap",
    group: "Text & captions",
    problem: "Captions cover the speaker or repeat on-screen text",
    cause: "Caption placement was set once and never adapted per scene.",
    prompt:
      "Fix caption placement scene by scene. Find where the speaker's face is in each shot and position captions in whatever band stays clear of it. When a title card or graphic already spells out the line being spoken, suppress the caption for that span so viewers aren't reading the same words twice.",
  },
  {
    id: "caption-timing",
    group: "Text & captions",
    problem: "Captions appear early or late",
    cause: "Real delivery never matches the written script's pacing.",
    prompt:
      "Re-time the captions against the audio, not the script. Transcribe the final mix with word timestamps, group words into short chunks of two to six, and show each chunk from the moment its first word starts until its last word ends. Where I ad-libbed or skipped a line, the captions should show what was actually said.",
  },
  {
    id: "fonts-missing",
    group: "Text & captions",
    problem: "Fonts fall back to a default typeface in the render",
    cause: "The headless browser captured frames before web fonts finished loading.",
    prompt:
      "The exported video uses a fallback font instead of the one in the design. Bundle the font files locally, preload them, and wait for document.fonts.ready before capturing the first frame. Render one frame with each typeface and confirm the correct font is used.",
  },
  // ── Look & framing ──
  {
    id: "wrong-aspect",
    group: "Look & framing",
    problem: "It's cropped or letterboxed on the platform",
    cause: "The canvas was built for one aspect ratio and posted in another.",
    prompt:
      "I need versions for each platform. Rework the layout responsively instead of cropping: 9:16 at 1080×1920 for Reels, TikTok and Shorts, 1:1 at 1080×1080 for feeds, and 16:9 at 1920×1080 for YouTube. Reposition text and key subjects for each ratio and export a contact sheet of one scene in all three.",
  },
  {
    id: "banding",
    group: "Look & framing",
    problem: "Gradients show visible banding",
    cause: "Smooth gradients get quantised by 8-bit video compression.",
    prompt:
      "Dark gradients look banded after export. Add a very subtle noise or dither layer over large gradients, avoid near-black flat fills, and raise the encode quality slightly. Show me a before-and-after crop of the worst area.",
  },
  // ── Export & render ──
  {
    id: "wont-play",
    group: "Export & render",
    problem: "The file won't play on a phone, browser or social app",
    cause: "Many phones, browsers and upload pipelines choke on HEVC, ProRes or .mov.",
    prompt:
      "Make a compatibility-safe delivery file: MP4 container, H.264 (High profile, yuv420p) video, AAC-LC audio, and the moov atom at the front via -movflags +faststart. Avoid HEVC, ProRes and .mov entirely. Run ffprobe on the result and give me codec, pixel format, resolution, fps, duration and size.",
  },
  {
    id: "too-big",
    group: "Export & render",
    problem: "The file is too large to upload",
    cause: "Frame-perfect renders default to near-lossless bitrates no platform needs.",
    prompt:
      "Create a lighter upload copy and leave the master alone. Target H.264 at roughly 4–5 Mbps for 1080p (2-pass if you can), keep the original frame rate, AAC at 192 kbps, faststart on. Tell me the before and after file sizes and whether any scene shows visible artefacts.",
  },
  {
    id: "render-fails",
    group: "Export & render",
    problem: "The render keeps failing",
    cause: "The agent retries blindly instead of reading the error.",
    prompt:
      "Stop retrying. Read the entire error log, quote the line that actually explains the failure, and summarise the root cause in a sentence. Fix that specific cause, prove it with a 5-second test render, and only then run the full render.",
  },
  {
    id: "weak-hook",
    group: "Story & structure",
    problem: "People scroll past in the first two seconds",
    cause: "The video opens with a logo, a greeting or setup instead of the payoff.",
    prompt:
      "Viewers leave before the point lands. Rework the first 2 seconds so they show the most surprising result, number or before/after from the video, with a one-line on-screen hook that makes a promise the rest of the video keeps. Move any intro, logo or greeting to after that moment or cut it. Give me three alternative hooks as stills so I can choose.",
  },
  {
    id: "too-long",
    group: "Story & structure",
    problem: "It runs too long for the platform",
    cause: "Every point in the script made it in, including the repeats.",
    prompt:
      "This is too long. Target [N] seconds. List every scene with its duration and the single point it makes, mark scenes that repeat an earlier point or don't move the story forward, and propose cuts that hit the target without breaking the voiceover mid-sentence. Show me the cut list before you re-render.",
  },
  {
    id: "no-cta",
    group: "Story & structure",
    problem: "The ending just stops",
    cause: "There's no final beat telling viewers what to do next.",
    prompt:
      "The video ends flat. Add a closing beat of 2 to 3 seconds: one clear call to action ([follow / visit / comment]), shown as large on-screen text that matches the video's style, timed to land on the last spoken words, with the music resolving instead of being cut. If it's meant to loop, make the last frame lead back into the first.",
  },
  {
    id: "unclear-point",
    group: "Story & structure",
    problem: "Viewers don't get the main point",
    cause: "The key message is said once, quickly, and never shown.",
    prompt:
      "People watch it but miss the point. Identify the single sentence that carries the main message, then reinforce it: put it on screen as the largest text in the video at the moment it's spoken, hold it long enough to read twice, and echo it visually at the end. Remove on-screen text elsewhere that competes with it.",
  },
  {
    id: "voice-quality",
    group: "Audio",
    problem: "The voice sounds thin, echoey or harsh",
    cause: "The raw recording went in without cleanup.",
    prompt:
      "My voice sounds rough. Apply a light, natural cleanup chain to the voice track only: a high-pass around 80 Hz, gentle noise reduction, a de-esser on harsh S sounds, light compression and a small presence lift. Don't make it sound processed. Render a 10-second before/after of the same line and tell me the settings you used.",
  },
  {
    id: "music-ends",
    group: "Audio",
    problem: "The music cuts off abruptly at the end",
    cause: "The track was trimmed to the video length mid-phrase.",
    prompt:
      "The music stops dead at the end. Either edit the track so a natural ending lines up with the final frame, or add a 1 to 2 second fade that finishes exactly as the picture ends. Keep the voice untouched and check there's no click at the last sample.",
  },
  {
    id: "too-fast",
    group: "Motion & timing",
    problem: "Text disappears before you can read it",
    cause: "On-screen text is timed to the voice, not to reading speed.",
    prompt:
      "Text flashes by too quickly. Make sure every on-screen line stays fully visible for at least 0.5 s plus about 0.3 s per word, extending holds or shortening the text where needed. List each line with its old and new on-screen duration.",
  },
  {
    id: "robotic-motion",
    group: "Motion & timing",
    problem: "Motion feels stiff or robotic",
    cause: "Everything moves with linear or identical easing.",
    prompt:
      "The animation feels mechanical. Replace linear timing with eased motion: ease-out for things entering, ease-in for things leaving, a slight overshoot on small UI pops, and stagger items that arrive together by 40 to 80 ms. Keep it consistent across scenes, and don't change the scene timings.",
  },
  {
    id: "static-holds",
    group: "Motion & timing",
    problem: "Long stretches feel frozen",
    cause: "Scenes hold a still layout while the voice keeps talking.",
    prompt:
      "Some scenes feel dead. Find every hold longer than about 2.5 s with no motion and add one purposeful change: a slow push-in, a highlight on the word being spoken, or the next element arriving. No decorative wiggles; each change should point at what's being said.",
  },
  {
    id: "jitter",
    group: "Motion & timing",
    problem: "Text shimmers or wobbles during slow moves",
    cause: "Slow transforms land on sub-pixel positions frame to frame.",
    prompt:
      "Text and thin lines shimmer during slow zooms and pans. Fix it by animating with GPU transforms only, keeping text on its own layer, avoiding scale on small text (move the camera or container instead), and snapping resting positions to whole pixels. Render a 3-second test of the worst scene for me to compare.",
  },
  {
    id: "line-breaks",
    group: "Text & captions",
    problem: "Captions break lines in awkward places",
    cause: "Lines wrap by width, not by phrase.",
    prompt:
      "Caption line breaks look clumsy. Re-break every caption by meaning: keep names, numbers with their units and short phrases together, never leave a single word alone on a line, and keep lines roughly balanced. Maximum two lines and about 32 characters per line.",
  },
  {
    id: "ui-safe-zone",
    group: "Text & captions",
    problem: "Captions hide under TikTok, Reels or Shorts buttons",
    cause: "Text was placed on the full frame, ignoring the app's interface.",
    prompt:
      "Captions and key text sit under the app's buttons. For a 1080×1920 video, keep all important text out of the top ~220 px, the bottom ~420 px and the right ~140 px. Move anything inside those zones, then export one still with the safe area outlined so I can check it.",
  },
  {
    id: "spelling",
    group: "Text & captions",
    problem: "Names, brands or terms are misspelled in captions",
    cause: "Auto-transcription guessed at words it didn't know.",
    prompt:
      "The captions get some words wrong. Here are the correct spellings: [names, brands, technical terms]. Fix every occurrence, then scan the full caption list for any other word that looks like a mis-hearing and show me those as a list before changing them.",
  },
  {
    id: "generic-look",
    group: "Look & framing",
    problem: "It looks like a generic template",
    cause: "Default fonts, colours and layouts were left as-is.",
    prompt:
      "This looks generic. Give it one clear art direction based on [my brand / reference] and apply it everywhere: one display font and one text font, a palette of at most 3 colours plus neutrals, one consistent corner radius and shadow, and one signature motion. Remove anything that doesn't fit. Show me three stills before rendering the full video.",
  },
  {
    id: "low-contrast",
    group: "Look & framing",
    problem: "Text is hard to read over busy footage",
    cause: "Text sits directly on bright or detailed backgrounds.",
    prompt:
      "Text gets lost over the footage. Make every text element pass WCAG AA contrast against what's behind it, using a subtle scrim, a soft shadow or a solid caption pill where needed, without darkening the whole frame. Check the brightest frames under each line and list any you changed.",
  },
  {
    id: "blurry-screens",
    group: "Look & framing",
    problem: "Screen recordings look blurry when zoomed",
    cause: "The capture was lower resolution than the zoom needs.",
    prompt:
      "The zoomed-in screen shots are soft. Work out the maximum zoom used, and either re-capture those screens at that scale (e.g. a 2x or 3x device scale factor in the headless browser) or limit the zoom so the source is never upscaled. Tell me which shots you re-captured and at what resolution.",
  },
  {
    id: "colour-shift",
    group: "Look & framing",
    problem: "Colours look washed out or shifted after export",
    cause: "The browser renders sRGB but the export is tagged or converted differently.",
    prompt:
      "Colours in the final video don't match the preview. Check the colour pipeline end to end and export as H.264 with BT.709 primaries, transfer and matrix tagged explicitly, full range only if the platform expects it. Compare a brand-colour swatch in the preview and the exported file and report the values.",
  },
  {
    id: "export-desync",
    group: "Export & render",
    problem: "Audio is in sync in preview but not in the exported file",
    cause: "Variable frame rate or a misaligned audio start in the mux.",
    prompt:
      "Audio drifts only in the exported file. Re-mux with a constant frame rate, make sure audio starts at exactly 0, and set the audio sample rate to 48 kHz. Verify by checking the timestamp of three sharp sounds in the export against the source and report the offsets.",
  },
  {
    id: "slow-render",
    group: "Export & render",
    problem: "Renders take far too long",
    cause: "Every frame re-does work that could be cached, and nothing runs in parallel.",
    prompt:
      "Rendering is too slow. Profile one frame and tell me where the time goes, then fix the biggest costs: preload and cache assets, remove per-frame layout and filter work, and render in parallel chunks if the engine supports it. Give me before/after render times for a 10-second clip.",
  },
  {
    id: "fps-mismatch",
    group: "Export & render",
    problem: "Motion looks juddery on the platform",
    cause: "The composition, capture and export frame rates don't match.",
    prompt:
      "Motion judders after upload. Pick one frame rate (30 or 60) and use it for the composition, frame capture and export alike, with constant frame rate and no frame-rate conversion step. Check the exported file's real frame rate and report it.",
  },
];
