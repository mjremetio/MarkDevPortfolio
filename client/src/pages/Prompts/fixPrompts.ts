/**
 * Follow-up prompts for the problems that show up after a first code-rendered
 * video (HTML/canvas/Three.js → MP4). Written for this site; the problem list
 * was inspired by Lumpong Automated's fix-it page, which is credited in the UI.
 */

export type FixGroup = "Audio" | "Motion & timing" | "Text & captions" | "Look & framing" | "Export & render";

export interface FixPrompt {
  id: string;
  group: FixGroup;
  problem: string;
  cause: string;
  prompt: string;
}

export const FIX_GROUPS: FixGroup[] = ["Audio", "Motion & timing", "Text & captions", "Look & framing", "Export & render"];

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
];
