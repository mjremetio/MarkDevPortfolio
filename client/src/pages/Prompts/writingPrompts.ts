// Writing and content prompts library for the /prompts page.
// Original prompts for freelance and full-stack developers, written for pasting into Claude or ChatGPT.
// Placeholders in [square brackets] are meant to be replaced before sending.

export type WritingCategory =
  | "Blog posts"
  | "LinkedIn & social"
  | "Case studies"
  | "Cold email & outreach"
  | "Proposals & quotes"
  | "Docs & READMEs"
  | "Newsletters"
  | "Editing & rewriting";

export interface WritingPrompt {
  id: string; // kebab-case, unique
  title: string; // short, sentence case, starts with a verb
  category: WritingCategory;
  level: "Beginner" | "Intermediate" | "Advanced";
  summary: string; // one sentence: what it gets you
  tags: string[]; // 2-4 short lowercase tags
  prompt: string; // the full prompt, ready to paste
}

export const WRITING_CATEGORIES: WritingCategory[] = [
  "Blog posts",
  "LinkedIn & social",
  "Case studies",
  "Cold email & outreach",
  "Proposals & quotes",
  "Docs & READMEs",
  "Newsletters",
  "Editing & rewriting",
];

export const WRITING_PROMPTS: WritingPrompt[] = [
  // ---------------------------------------------------------------------------
  // Blog posts
  // ---------------------------------------------------------------------------
  {
    id: "write-blog-post-from-notes",
    title: "Turn rough notes into a blog post",
    category: "Blog posts",
    level: "Beginner",
    summary:
      "Shapes messy bullet points into a clear, readable post in your voice, without padding.",
    tags: ["blog", "drafting", "notes"],
    prompt: `Turn my rough notes into a blog post.

Notes: [paste your bullet points, snippets, links and half-sentences]
Who it is for: [e.g. "junior React developers", "small business owners thinking about a new site"]
The one thing a reader should take away: [one sentence]
Length: [e.g. "about 800 words"]
My voice: [e.g. "casual and direct, first person, a bit dry", or paste a paragraph you wrote before]

Please:
1. Find the main point in my notes and build the post around it. Drop notes that do not support it and list them at the end.
2. Use this shape: a short opening that states the problem, 3 to 5 sections with plain subheadings, and a short ending with one next step for the reader.
3. Keep my facts, numbers and examples exactly as given. Do not invent stats, quotes, tools or experiences. If a section needs an example I did not give, write [ADD EXAMPLE] instead.
4. Avoid fluff and clichés: no "in today's fast-paced world", no "game-changer", no "let's dive in", no "unlock".
5. Use short paragraphs and plain words. Put code in fenced blocks if my notes include code.

Output: 3 title options, the full post in Markdown, then a list of the notes I left out.`,
  },
  {
    id: "write-blog-outline-and-headlines",
    title: "Plan a blog post outline and headlines",
    category: "Blog posts",
    level: "Beginner",
    summary:
      "Gives you a tight outline and honest headline options before you write a single paragraph.",
    tags: ["blog", "outline", "headlines"],
    prompt: `Help me plan a blog post before I write it.

Topic: [e.g. "why I moved my side projects from Heroku to Fly.io"]
Who it is for: [audience and their level]
What I actually know or did: [your experience, results and examples, as bullet points]
Goal of the post: [e.g. "get found in search", "show clients how I think", "share a lesson"]

Please:
1. Write 8 headline options in different styles: plain how-to, lesson learned, question, and specific number. Every headline must be something the post can deliver. No clickbait.
2. Recommend the best headline for my goal and say why in one line.
3. Write an outline with 4 to 6 sections. Under each, list the points to cover and which of my examples belongs there.
4. Mark any section where I do not have enough material yet with [NEED: what is missing].
5. Suggest a one-sentence intro hook based only on my real experience.

Output: the headline list, the recommendation, the outline as nested bullets, and the hook.`,
  },
  {
    id: "write-technical-tutorial",
    title: "Write a step-by-step technical tutorial",
    category: "Blog posts",
    level: "Intermediate",
    summary:
      "Produces a tutorial that a reader can follow end to end, with tested-looking steps and clear prerequisites.",
    tags: ["tutorial", "technical", "blog"],
    prompt: `Write a technical tutorial from the working code and steps I give you.

What the reader will build: [e.g. "a contact form in Next.js that sends email with Resend"]
Reader level: [e.g. "knows React basics, new to server actions"]
Stack and versions: [e.g. "Next.js 14, Node 20, TypeScript"]
My working code: [paste the final code, file by file]
Steps I took: [paste in order, including commands you ran]
Gotchas I hit: [errors, confusing parts and how you fixed them]

Please:
1. Start with what the reader will have at the end and a short prerequisites list.
2. Break the work into numbered steps. Each step has one goal, the exact command or code, and one line on why.
3. Use only my code and commands. Do not invent flags, APIs or package names. If a step seems to be missing, write [CHECK: what seems missing] instead of filling it in.
4. Put my gotchas where they happen, as short "If you see X, do Y" notes.
5. End with how to test it works and 2 or 3 ideas to extend it.
6. No filler intros, no "simply" or "just", no hype.

Output: a title, the full tutorial in Markdown with fenced code blocks labelled by language, then a list of any [CHECK] items.`,
  },
  {
    id: "write-postmortem-blog",
    title: "Write a public postmortem of something that broke",
    category: "Blog posts",
    level: "Advanced",
    summary:
      "Turns an incident into an honest, blameless write-up with a clear timeline, cause and fixes.",
    tags: ["postmortem", "incident", "blog"],
    prompt: `Help me write a public postmortem of an incident or failed launch on one of my projects.

What happened: [short description]
Timeline: [timestamps and events, as accurate as you have them]
Impact: [real numbers only: users affected, downtime, errors, money, or "unknown"]
Root cause: [what you found]
Contributing factors: [anything that made it worse or slower to fix]
What I changed: [fixes already made]
What I still plan to do: [follow-ups]
Audience: [e.g. "my users", "other developers", "a client"]
What I cannot share: [anything private or under NDA]

Please:
1. Use this structure: summary (3 sentences), impact, timeline, root cause, contributing factors, what went well, what went badly, fixes, follow-ups.
2. Keep it blameless. Describe systems and decisions, not people.
3. Use only the facts and numbers I gave. Where I wrote "unknown", say it is unknown. Do not estimate or round up to make it sound better or worse.
4. Explain the root cause in a way a non-specialist reader can follow, then add one technical paragraph for developers.
5. Leave out anything on my "cannot share" list and check the draft does not hint at it.
6. Keep the tone plain and accountable. No spin, no "we take this very seriously" lines.

Output: the full postmortem in Markdown, then a short list of any places where my facts were thin and need checking.`,
  },

  // ---------------------------------------------------------------------------
  // LinkedIn & social
  // ---------------------------------------------------------------------------
  {
    id: "write-linkedin-lesson-post",
    title: "Write a LinkedIn post about something I learned building",
    category: "LinkedIn & social",
    level: "Beginner",
    summary:
      "Turns a real lesson from a build into a short, specific post that sounds like you, not a guru.",
    tags: ["linkedin", "lesson", "post"],
    prompt: `Write a LinkedIn post about something I learned while building a project.

What I was building: [one line]
What went wrong or surprised me: [the specific moment]
What I learned: [the lesson in your own words]
Proof or detail: [a real number, a code change, a before and after, or a screenshot you will attach]
Who I want to reach: [e.g. "other freelancers", "hiring managers", "agency owners"]

Please:
1. Open with the specific moment, not a general statement. The first line must make sense on its own before "see more".
2. Keep it under 200 words, in short lines, first person.
3. Use only my facts and numbers. Do not invent results, client names or reactions.
4. Avoid LinkedIn clichés: no "I'm humbled", no "here's the thing", no "agree?", no one-word lines for drama, no rows of emojis.
5. End with a plain question or takeaway that invites a real reply, not a bait question.
6. Suggest up to 3 relevant hashtags, or none if they would not help.

Output: 2 versions (one story-led, one tip-led), then the hashtags.`,
  },
  {
    id: "write-x-thread-from-post",
    title: "Turn a blog post into a short thread",
    category: "LinkedIn & social",
    level: "Beginner",
    summary:
      "Splits a long post into a thread where each part stands on its own and links back to the full piece.",
    tags: ["thread", "repurpose", "social"],
    prompt: `Turn my blog post into a thread for X, Threads or Bluesky.

Post: [paste the full post or its main sections]
Link to the post: [URL]
Platform and limit: [e.g. "X, 280 characters per post"]
Number of posts: [e.g. 5 to 8]

Please:
1. Write a first post that states the most useful point from the article in plain words. No "a thread" or pointing-down emojis.
2. Give each following post one idea, a fact or a short code tip, taken from the article. Each should make sense if read alone.
3. Use only what is in my post. Do not add new claims or numbers.
4. Stay under the character limit for every post and show the count after each one.
5. Put the link in the last post with one line on what readers get from the full version.

Output: the numbered thread with character counts.`,
  },
  {
    id: "write-linkedin-launch-post",
    title: "Write a launch post for a shipped project",
    category: "LinkedIn & social",
    level: "Intermediate",
    summary:
      "Announces something you shipped by leading with the problem and the result, not a list of features.",
    tags: ["linkedin", "launch", "announcement"],
    prompt: `Write a LinkedIn post announcing a project I shipped.

Project: [name and one-line description]
Who it is for: [the user or client]
The problem it solves: [in their words if you have them]
What I built and with what: [features that matter and the stack]
Results so far: [real numbers only, e.g. "40 sign-ups in the first week", or "just launched, no numbers yet"]
Client permission: [can you name the client? yes or no]
Link: [URL]
What I want from the post: [e.g. "freelance leads", "feedback", "job interviews"]

Please:
1. Lead with the problem or the result, not "I'm excited to announce".
2. Keep features to the 2 or 3 that matter to the user, and say why each matters.
3. Mention the stack in one line for developers, near the end.
4. Use only my numbers. If there are none yet, do not hint at results.
5. If I cannot name the client, describe them generically (e.g. "a logistics startup").
6. Under 220 words, short paragraphs, no clichés or hype words like "revolutionary" or "seamless".
7. End with a clear call to action that matches my goal.

Output: 2 versions (one short, one with a little more story), then a one-line comment I can post with the link if the platform punishes links in posts.`,
  },
  {
    id: "write-content-repurpose-plan",
    title: "Plan a month of posts from one piece of work",
    category: "LinkedIn & social",
    level: "Advanced",
    summary:
      "Turns one project or article into a month of varied posts across platforms, all grounded in real material.",
    tags: ["content plan", "repurpose", "social"],
    prompt: `Help me plan a month of social posts from one piece of work.

Source material: [paste the case study, article, talk notes or project write-up]
Platforms: [e.g. "LinkedIn 3 times a week, X daily"]
My goal: [e.g. "get 2 freelance leads this month", "grow to 1,000 followers"]
Audience: [who and what they care about]
Assets I have: [screenshots, demo video, code snippets, client quote with permission]
Time I can spend: [e.g. "30 minutes a day"]

Please:
1. Pull out every usable angle from the source: lessons, mistakes, decisions, numbers, before and after, code tips, behind the scenes.
2. Map angles to post types: story, tip, carousel outline, short video script, poll, and question.
3. Build a 4-week calendar: date, platform, post type, angle, and which asset to use.
4. Fully write the first 3 posts. Outline the rest in 2 lines each.
5. Use only facts and numbers that appear in my source. Do not invent results, quotes or client details.
6. No clichés, no engagement bait, no "comment YES for the template" lines.
7. Suggest one simple way to track whether the plan is working against my goal.

Output: the angle list, the calendar as a table, the 3 full posts, and the tracking note.`,
  },

  // ---------------------------------------------------------------------------
  // Case studies
  // ---------------------------------------------------------------------------
  {
    id: "write-case-study-card",
    title: "Write a short case study card for my portfolio",
    category: "Case studies",
    level: "Beginner",
    summary:
      "Condenses a project into a tight portfolio card: one line each for problem, what you did and the result.",
    tags: ["portfolio", "case study", "summary"],
    prompt: `Write a short case study card for a project in my portfolio grid.

Project name: [name]
Client or context: [e.g. "a local gym", "personal project"; say if the client can be named]
Problem: [one or two sentences]
What I did: [your role, main features and stack]
Result: [real numbers or real outcomes, or "no numbers yet"]

Please:
1. Write a title of 6 words or fewer.
2. Write three lines: Problem, What I did, Result. Each under 20 words.
3. Use only my facts. If I have no numbers, describe a concrete outcome (e.g. "replaced a 3-step manual process") instead of inventing one.
4. Add 3 to 5 short stack tags.
5. No buzzwords: no "leveraged", "cutting-edge", "seamless" or "robust".

Output: the title, the three lines, and the tags, ready to paste.`,
  },
  {
    id: "write-case-study-problem-approach-result",
    title: "Write a case study from a shipped project",
    category: "Case studies",
    level: "Intermediate",
    summary:
      "Turns a finished project into a problem, approach and result case study with real numbers and clear decisions.",
    tags: ["case study", "portfolio", "results"],
    prompt: `Write a case study for my portfolio from a project I shipped.

Project: [name and one-line description]
Client: [name if you have permission, or a generic description]
My role: [e.g. "solo full-stack developer", "front-end lead in a team of 4"]
Timeline: [e.g. "6 weeks, March to April 2026"]
The problem: [what was wrong or missing before, with numbers if you have them]
Constraints: [budget, deadline, legacy systems, team size]
My approach: [key decisions, what you tried, what you dropped and why]
Stack: [languages, frameworks, services]
Results: [real numbers only: speed, conversion, time saved, revenue, errors, users. Include how and when you measured them]
Client quote: [paste it if you have one with permission, or "none"]
Visuals available: [screenshots, diagrams, before and after]

Please:
1. Structure it as: summary (2 sentences), the problem, the approach, the result, and what I would do differently.
2. In the approach, focus on 2 or 3 decisions and the trade-off behind each, not a list of every feature.
3. Use only my numbers and say how they were measured. If a result has no number, describe it concretely. Never invent or round up metrics.
4. Only include a client quote if I pasted one. Do not write a quote.
5. Suggest where each visual should go, with a one-line caption.
6. Plain English, no fluff, no clichés like "took it to the next level". About 600 to 900 words.

Output: a title, the case study in Markdown, the visual placement list, and a 1-sentence summary for a portfolio card.`,
  },
  {
    id: "write-case-study-client-questions",
    title: "Prepare questions to get real numbers from a client",
    category: "Case studies",
    level: "Intermediate",
    summary:
      "Gives you a short, friendly set of questions to collect results and a usable quote after a project ends.",
    tags: ["case study", "client", "interview"],
    prompt: `Help me prepare questions to send a past client so I can write an honest case study.

Project: [what you built and when it launched]
What I already know: [any numbers or feedback you have]
What I am missing: [e.g. "conversion before and after", "time saved per week", "a quote"]
Relationship: [e.g. "friendly, still in touch", "formal, ended months ago"]
How I will ask: [email, call, form]

Please:
1. Write a short message asking if they are open to a case study, including how I will use it and that they can review it before it goes live.
2. Write 6 to 8 questions, ordered from easy to specific. Include questions that get numbers (before and after, how measured) and ones that get a quote in their own words.
3. Avoid leading questions like "how much did the new site improve sales?". Ask neutrally.
4. Add an option for them to stay anonymous or share numbers privately.
5. Keep the whole thing short enough to answer in 10 minutes.

Output: the intro message, the numbered questions, and a one-line follow-up for if they do not reply in a week.`,
  },
  {
    id: "write-case-study-long-form",
    title: "Write a long-form technical case study",
    category: "Case studies",
    level: "Advanced",
    summary:
      "Produces a deep case study for technical readers with architecture, trade-offs, measured results and honest limits.",
    tags: ["case study", "architecture", "technical"],
    prompt: `Write a long-form technical case study for developers and technical hiring managers.

Project: [name, what it does, who uses it]
Scale: [users, requests, data size, team size, real numbers only]
Starting point: [the old system or the blank page, and its problems]
Architecture: [components, data flow, hosting; paste a diagram description or notes]
Key decisions: [for each: options considered, what you chose, why, and what it cost]
Hard problems: [bugs, performance issues, migrations, and how you solved them]
Measured results: [metrics with before and after values, how and when measured]
What did not work: [approaches you abandoned]
What I would change now: [honest reflections]
Code snippets I can share: [paste, or "none"]
NDA limits: [anything you cannot name or show]

Please:
1. Structure: overview, context and constraints, architecture, 3 key decisions (each with options, choice, trade-off), hard problems, results, what did not work, what I would change.
2. Write an architecture section a reader can picture, and suggest a diagram with its boxes and arrows listed.
3. Use only my metrics, with method and date. If a metric is missing, leave it out rather than estimate.
4. Keep the "what did not work" section honest. It builds more trust than polish.
5. Respect my NDA limits. Replace names with generic descriptions and check nothing identifying slips through.
6. Plain, precise English. No hype, no clichés, no invented details. About 1,500 to 2,500 words.

Output: a title, the full case study in Markdown, the diagram description, and a list of facts I should double-check before publishing.`,
  },

  // ---------------------------------------------------------------------------
  // Cold email & outreach
  // ---------------------------------------------------------------------------
  {
    id: "write-cold-email-agency",
    title: "Write a cold email to an agency for overflow work",
    category: "Cold email & outreach",
    level: "Intermediate",
    summary:
      "Writes a short, specific email pitching yourself as a reliable developer an agency can hand work to.",
    tags: ["cold email", "agency", "freelance"],
    prompt: `Write a cold email to a digital agency offering to take on their development overflow work.

Agency name: [name]
What I know about them: [their clients, stack, recent work, job posts, or something specific from their site]
Who I am writing to: [name and role if known, e.g. "Head of Delivery"]
What I offer: [e.g. "React and Next.js builds from Figma, WordPress to headless migrations"]
Proof: [1 or 2 relevant projects with links and real results]
Availability: [e.g. "15 to 20 hours a week from next month"]
Rate or engagement style: [optional, e.g. "fixed price per page or day rate"]
Ask: [e.g. "a 15-minute call", "a small paid test task"]

Please:
1. Keep it under 120 words in the body.
2. Open with something specific about the agency, not about me. Only use what I told you; do not invent details about them.
3. Say clearly what I do, for whom, and one piece of proof with a link.
4. Make the ask small and easy to say yes to.
5. Avoid clichés: no "I hope this email finds you well", no "I'd love to pick your brain", no "synergy".
6. Write 3 subject lines under 6 words each. No fake "Re:" or tricks.

Output: the 3 subject lines, the email, and a 2-line P.S. option.`,
  },
  {
    id: "write-follow-up-sequence",
    title: "Write a polite follow-up sequence",
    category: "Cold email & outreach",
    level: "Intermediate",
    summary:
      "Gives you three short follow-ups that add something new each time and know when to stop.",
    tags: ["follow-up", "email", "outreach"],
    prompt: `Write a short follow-up sequence for an outreach email that got no reply.

Original email: [paste it]
Who it went to: [role and company]
Days since sent: [number]
New things I can add: [e.g. "a new relevant project", "a quick idea for their site", "a short Loom video"]

Please:
1. Write 3 follow-ups, to be sent around day 3, day 8 and day 15 after the first email.
2. Each one adds something new and useful (a link, an idea, a short insight). No "just bumping this" or "circling back".
3. Keep each under 70 words.
4. The last one is a polite close: say I will not follow up again and leave the door open.
5. Use only facts I gave you. Do not invent results or mutual contacts.
6. No guilt-tripping, no fake urgency.

Output: the 3 emails with suggested send days and a subject line for each (or a note to reply in the same thread).`,
  },
  {
    id: "write-referral-ask",
    title: "Ask a past client for a referral",
    category: "Cold email & outreach",
    level: "Beginner",
    summary:
      "Writes a short, warm message asking a happy client to introduce you to someone who needs similar work.",
    tags: ["referral", "client", "email"],
    prompt: `Write a message asking a past client for a referral.

Client name: [name]
What I did for them: [project and when]
Result they got: [real outcome, if you know it]
Our relationship: [e.g. "friendly, we chat now and then", "formal"]
Who I want to be introduced to: [e.g. "other clinic owners who need a booking site"]
Channel: [email, LinkedIn message, WhatsApp]

Please:
1. Keep it under 90 words.
2. Start with a genuine, specific check-in about their project. Do not invent details.
3. Make the ask specific: the kind of person and the kind of project.
4. Make it easy: offer a 2-line blurb they can forward.
5. Give them an easy way to say no without awkwardness.
6. No clichés, no flattery.

Output: the message, then the forwardable blurb.`,
  },
  {
    id: "write-personalised-outreach-research",
    title: "Research and personalise outreach at scale",
    category: "Cold email & outreach",
    level: "Advanced",
    summary:
      "Builds a repeatable process to research prospects and write emails that are personal without being fake.",
    tags: ["outreach", "research", "personalisation"],
    prompt: `Help me build a repeatable outreach process for [number] prospects that stays honest and personal.

My offer: [what you do and for whom]
Ideal client: [industry, size, signs they need you]
Proof: [2 or 3 projects with real results and links]
Prospect list: [paste names, companies, websites and anything you know, or describe where the list comes from]
Volume: [e.g. "10 emails a week"]

Please:
1. Define 3 to 5 signals that show a prospect needs my offer (e.g. "slow mobile site", "hiring a front-end dev", "outdated booking flow") and how to check each in under 5 minutes.
2. Write a research template: what to look at, what to note, and a field for one specific observation.
3. Write a base email with clear slots: [observation], [relevant proof], [small ask]. Under 110 words.
4. Fill it in for 3 of my prospects, using only the information I gave about them. If I gave nothing specific, write [NEED OBSERVATION] instead of inventing one.
5. Write rules to keep it honest: no fake compliments, no claiming to be a fan, no invented mutual connections, no pretending an audit was done if it was not.
6. Suggest how to track replies and what reply rate means the email needs changing.
7. Note the basics of staying compliant with email rules in my region: [your country], such as a clear identity and an easy way to opt out.

Output: the signal list, the research template, the base email, the 3 filled examples, the honesty rules, and the tracking notes.`,
  },

  // ---------------------------------------------------------------------------
  // Proposals & quotes
  // ---------------------------------------------------------------------------
  {
    id: "write-quick-quote-email",
    title: "Write a quick quote email for a small job",
    category: "Proposals & quotes",
    level: "Beginner",
    summary:
      "Sends a clear price for a small job with what is included, what is not, and how to get started.",
    tags: ["quote", "pricing", "email"],
    prompt: `Write a short email quoting a price for a small job.

Client name: [name]
What they asked for: [paste their request or summarise it]
What I will deliver: [list]
Not included: [list, e.g. "copywriting, hosting costs, ongoing maintenance"]
Price: [amount and currency, fixed or hourly]
Timeline: [e.g. "5 working days from deposit"]
Payment terms: [e.g. "50% upfront, 50% on delivery"]
Next step: [e.g. "reply to confirm and I will send the invoice"]

Please:
1. Keep it under 150 words.
2. Restate their need in one line so they know I understood.
3. List what is included and not included as short bullets.
4. State the price, timeline and terms plainly. No apologising for the price.
5. End with one clear next step.
6. Use only the details I gave. No fluff or clichés.

Output: a subject line and the email.`,
  },
  {
    id: "write-project-proposal",
    title: "Write a project proposal with scope and price options",
    category: "Proposals & quotes",
    level: "Intermediate",
    summary:
      "Builds a clear proposal with scope, milestones, three price options and the terms that protect both sides.",
    tags: ["proposal", "scope", "pricing"],
    prompt: `Write a project proposal for a prospective client.

Client: [name and what they do]
Their goal: [what they want to achieve, in their words if possible]
Problem today: [what is not working now]
What they asked for: [features or deliverables mentioned]
My recommended solution: [your approach in a few lines]
Stack: [what you will use]
Milestones: [list with rough durations]
Price options: [3 options, e.g. "Essential, Recommended, Complete", with what each includes and the price]
Payment terms: [e.g. "40% to start, 30% at milestone 2, 30% on launch"]
Assumptions: [e.g. "client supplies copy and images by week 2"]
Out of scope: [list]
Proof: [1 or 2 relevant projects with results and links]
Proposal valid until: [date]

Please:
1. Structure: summary, their goal, my approach, scope, milestones and timeline, price options, assumptions, out of scope, next steps.
2. Write the summary in 3 sentences focused on their outcome, not my process.
3. Show the price options as a table: Option | Includes | Timeline | Price. Mark the one I recommend and say why in one line.
4. Make assumptions and out-of-scope items clear and specific, so scope creep is easy to point to later.
5. Use only my numbers, dates and results. Do not invent proof, guarantees or client details.
6. No fluff, no "we are passionate about", no buzzwords. Plain, confident English.

Output: the full proposal in Markdown, then a 3-line cover email to send with it.`,
  },
  {
    id: "write-scope-change-request",
    title: "Write a scope change request mid-project",
    category: "Proposals & quotes",
    level: "Intermediate",
    summary:
      "Handles a new client request politely, with the impact on time and cost spelled out before work starts.",
    tags: ["scope", "client", "change request"],
    prompt: `Write a scope change request for a client who asked for something outside the original agreement.

Original scope: [paste the relevant part of the proposal or contract]
New request: [what they asked for, in their words]
Why it is out of scope: [one line]
Impact: [extra hours or days, new cost, effect on the launch date]
Options: [e.g. "add it now for X", "swap it for feature Y", "do it in phase 2 after launch"]
Relationship tone: [e.g. "friendly, long-term client", "new client, keep it formal"]

Please:
1. Start positively and show I understand why they want it.
2. Explain plainly that it is outside the agreed scope, pointing to the original agreement without sounding defensive.
3. Lay out 2 or 3 options with cost and timeline for each, in a short list.
4. Ask for written approval before starting.
5. Keep it under 200 words. No guilt, no passive-aggressive phrasing, no clichés.
6. Use only my numbers.

Output: a subject line and the message.`,
  },
  {
    id: "write-value-based-pricing-options",
    title: "Design value-based pricing options for a proposal",
    category: "Proposals & quotes",
    level: "Advanced",
    summary:
      "Works out three price options anchored to the client's outcome and your costs, with risks and how to present them.",
    tags: ["pricing", "proposal", "strategy"],
    prompt: `Help me design value-based pricing options for a project proposal.

Client and goal: [who they are and the business outcome they want]
Value of the outcome: [what success is worth to them, with their numbers if they shared any, or "unknown"]
My estimated effort: [hours or days per part]
My minimum acceptable price: [the floor you will not go below]
My usual rate: [hourly or daily]
Budget signals from the client: [anything they said about budget]
Risks: [unclear requirements, third-party APIs, tight deadline]
Competition: [are they comparing quotes? from whom?]

Please:
1. Sanity-check the value. If I wrote "unknown", list 3 questions I should ask the client to find it out, and do not invent a figure.
2. Design 3 options (small, recommended, large) that differ in outcome and risk, not just hours. For each, give scope, timeline, price and the reasoning.
3. Make sure no option goes below my minimum, and show the effective hourly rate for each.
4. Suggest one add-on or retainer that fits naturally after launch.
5. List the main risks for me and how each option handles them (buffers, phases, change requests).
6. Write a short paragraph I can put in the proposal to explain the options without jargon.
7. Do not invent client numbers, market rates or guarantees.

Output: the value questions or check, an options table (Option | Scope | Timeline | Price | Effective rate), the add-on, the risk table, and the proposal paragraph.`,
  },

  // ---------------------------------------------------------------------------
  // Docs & READMEs
  // ---------------------------------------------------------------------------
  {
    id: "write-side-project-readme",
    title: "Write a README for a side project",
    category: "Docs & READMEs",
    level: "Beginner",
    summary:
      "Creates a clear README that tells visitors what the project is, how to run it and what it is built with.",
    tags: ["readme", "docs", "github"],
    prompt: `Write a README for one of my side projects.

Project name: [name]
What it does: [one or two sentences]
Why I built it: [one line]
Demo link and screenshot: [URL and image path, or "none"]
Stack: [languages, frameworks, services]
How to run it locally: [exact commands you use, in order]
Environment variables: [names and what they are for, never the values]
Main features: [list]
Status: [e.g. "working, not maintained", "in progress"]
License: [e.g. MIT, or "none yet"]

Please:
1. Use this order: title and one-line description, screenshot or demo, features, tech stack, getting started, environment variables, project structure (only if I gave it), status, license.
2. Use my commands exactly. Do not invent scripts, flags or setup steps. If something seems missing, add [CHECK: ...].
3. List environment variables in a table with name and purpose, and a note to copy .env.example.
4. Keep it scannable: short sections, bullet lists, fenced code blocks.
5. No badges unless I ask, no hype, no "blazing fast" or "beautifully crafted".

Output: the full README.md in Markdown, then any [CHECK] items.`,
  },
  {
    id: "write-api-endpoint-docs",
    title: "Document API endpoints from my code",
    category: "Docs & READMEs",
    level: "Intermediate",
    summary:
      "Turns route handlers into clear endpoint docs with parameters, examples and error responses.",
    tags: ["api", "docs", "reference"],
    prompt: `Write API reference docs for the endpoints in my code.

Code: [paste the route handlers, validation schemas and types]
Base URL: [e.g. https://api.example.com/v1]
Auth method: [e.g. "Bearer token in the Authorization header"]
Audience: [e.g. "front-end developers on my team", "public API users"]
Format: [Markdown, or an OpenAPI 3.1 YAML file]

Please:
1. For each endpoint, document: method and path, short description, auth needed, path and query parameters, request body, success response, and error responses.
2. Show parameters in a table: Name | In | Type | Required | Description.
3. Give one example request (curl) and one example response for each endpoint, using realistic placeholder values.
4. Take every field, type and status code from my code. Do not invent fields, endpoints or error codes. If behaviour is unclear from the code, add [CHECK: ...].
5. Add a short section at the top on auth, rate limits (only if they are in the code) and error format.
6. Plain, precise English. No marketing language.

Output: the full docs in my chosen format, then any [CHECK] items.`,
  },
  {
    id: "write-contributing-guide",
    title: "Write a contributing guide for an open source repo",
    category: "Docs & READMEs",
    level: "Intermediate",
    summary:
      "Explains how to set up, make changes and open a pull request, so new contributors do not get stuck.",
    tags: ["contributing", "open source", "docs"],
    prompt: `Write a CONTRIBUTING.md for my open source project.

Project: [name and what it does]
Setup steps: [exact commands to install, run and test]
Branch and commit conventions: [e.g. "feature/short-name", "Conventional Commits"]
Code style tools: [e.g. "ESLint, Prettier, run npm run lint"]
Tests: [how to run them and what is expected in a PR]
What contributions I want: [e.g. "bug fixes, docs, tests; ask before big features"]
How to report bugs: [issue template, info to include]
Review process: [who reviews, how long it usually takes]
Code of conduct: [link, or "none yet"]

Please:
1. Sections: welcome (2 lines), ways to contribute, setup, making changes, commit messages, tests, opening a pull request, reporting bugs, getting help.
2. Use my commands and conventions exactly. Do not invent tools or rules. Mark gaps with [CHECK: ...].
3. Include a short pull request checklist.
4. Be welcoming but brief. No long speeches about community.

Output: the full CONTRIBUTING.md in Markdown, then any [CHECK] items.`,
  },
  {
    id: "write-architecture-decision-record",
    title: "Write an architecture decision record",
    category: "Docs & READMEs",
    level: "Advanced",
    summary:
      "Captures a technical decision with context, options, trade-offs and consequences, so future you knows why.",
    tags: ["adr", "architecture", "decisions"],
    prompt: `Help me write an architecture decision record (ADR) for a technical choice on my project.

Decision: [e.g. "use Postgres with Drizzle instead of MongoDB"]
Date and status: [e.g. "2026-11-28, accepted"]
Context: [what problem forced the decision, constraints, scale, team skills, deadlines]
Options considered: [list each with what you know about it]
Evidence: [benchmarks you ran, docs you read, prototypes, costs; real numbers only]
What we chose and why: [your reasoning]
Who was involved: [roles]
Related ADRs or docs: [links, or "none"]

Please:
1. Use this structure: title, status, date, context, decision drivers, options considered, decision, consequences (good, bad and neutral), follow-ups.
2. For each option, list pros and cons tied to my decision drivers, not generic ones.
3. Be honest about the downsides of the chosen option and what would make us revisit it.
4. Use only my evidence and numbers. If a claim has no evidence, mark it as an assumption.
5. Keep it short enough to read in 5 minutes. Plain English, no filler.
6. Add a short "revisit if" list with clear triggers (e.g. "writes exceed 5,000 per second").

Output: the ADR in Markdown, ready to save as docs/adr/[number]-[short-title].md.`,
  },

  // ---------------------------------------------------------------------------
  // Newsletters
  // ---------------------------------------------------------------------------
  {
    id: "write-monthly-newsletter",
    title: "Write a monthly newsletter from my updates",
    category: "Newsletters",
    level: "Beginner",
    summary:
      "Turns a month of notes into a short, friendly newsletter people will actually read to the end.",
    tags: ["newsletter", "email", "updates"],
    prompt: `Write my monthly newsletter from these updates.

Updates this month: [paste notes: what you built, shipped, learned, read, wrote]
Links to include: [URLs with one line each]
Audience: [e.g. "past clients and developer friends"]
My voice: [e.g. "warm, short, a bit funny", or paste an old issue]
One thing I want readers to do: [e.g. "read my new case study", "reply if they need a site"]
Length: [e.g. "under 400 words"]

Please:
1. Write a subject line under 7 words that names something specific from this month.
2. Open with one short line about the month, not "Hope you are well".
3. Group updates into 2 to 4 short sections with plain headings.
4. Use only my updates and links. Do not invent news, numbers or recommendations.
5. Put the one call to action near the end, once.
6. No clichés, no filler, no "without further ado".

Output: 3 subject line options, a preview text line, then the full newsletter.`,
  },
  {
    id: "write-newsletter-from-links",
    title: "Write a curated links newsletter with my take",
    category: "Newsletters",
    level: "Intermediate",
    summary:
      "Turns a list of links and your notes into a curated issue where each item says why it matters.",
    tags: ["newsletter", "curation", "links"],
    prompt: `Write a curated newsletter issue from links I saved and my notes on them.

Links and my notes: [paste each URL with 1 to 3 lines of your own thoughts]
Theme of the issue: [optional, e.g. "front-end performance"]
Audience: [who they are and their level]
Number of items: [e.g. 5 to 7]
My voice: [describe or paste a sample]

Please:
1. Pick the strongest items and order them, best first. Tell me which ones you cut and why.
2. For each item: a short heading, one sentence on what it is, and one or two sentences of my take based on my notes.
3. Do not describe what a link says beyond what I told you. If my note is too thin to write a take, write [ADD YOUR TAKE] instead of guessing.
4. Write a 2-line intro that ties the items together, and a 1-line sign-off.
5. No hype words, no "must-read", no "mind-blowing".

Output: 3 subject lines, the intro, the items, the sign-off, and the list of cut items.`,
  },
  {
    id: "write-client-project-update",
    title: "Write a weekly project update for a client",
    category: "Newsletters",
    level: "Intermediate",
    summary:
      "Gives a client a clear weekly update: what is done, what is next, what you need from them and any risks.",
    tags: ["client", "update", "status"],
    prompt: `Write a weekly project update email for my client.

Project: [name]
Week: [number or dates]
Done this week: [list]
Planned for next week: [list]
What I need from the client: [content, approvals, access, with dates]
Risks or delays: [anything that could affect the timeline or budget, or "none"]
Hours or budget used: [real numbers, if you share these]
Demo or preview link: [URL, or "none"]
Client type: [e.g. "non-technical founder", "technical product manager"]

Please:
1. Keep it scannable: a 2-line summary at the top, then short sections for done, next, needed from you, and risks.
2. Write for my client type. For non-technical clients, explain any technical item in plain words.
3. Put requests to the client in bold with a due date, so they are hard to miss.
4. Be honest about risks and delays. Say what I am doing about each one. Do not hide or soften bad news.
5. Use only my facts and numbers. No fluff, no "exciting progress" filler.
6. Under 250 words.

Output: a subject line and the email.`,
  },
  {
    id: "write-newsletter-welcome-sequence",
    title: "Write a welcome email sequence for new subscribers",
    category: "Newsletters",
    level: "Advanced",
    summary:
      "Plans and writes a short welcome sequence that sets expectations, shares your best work and earns replies.",
    tags: ["newsletter", "email sequence", "onboarding"],
    prompt: `Help me write a welcome email sequence for people who just subscribed to my newsletter.

Who subscribes: [audience and where they sign up, e.g. "from my blog posts on Next.js"]
What the newsletter is: [topic, how often it goes out]
What I offer beyond it: [e.g. "freelance web builds", "a paid course", or "nothing, it is a hobby"]
My best pieces: [3 to 5 links with one line each]
My story: [2 or 3 real facts about you and why you write]
My voice: [describe or paste a sample]
Number of emails: [e.g. 3 to 5 over 2 weeks]

Please:
1. Plan the sequence: for each email, give the send day, goal and main content.
2. Email 1 sends right away: thank them, say what to expect and how often, and ask one easy question they can reply to.
3. Later emails share my best pieces with context on why each matters, and tell my story briefly.
4. Mention my paid offer at most once, softly, and only if I listed one.
5. Use only my facts, links and story. Do not invent achievements, numbers or testimonials.
6. Keep each email under 200 words. No clichés, no fake scarcity, no "you won't believe".
7. Suggest what to track for each email (opens, clicks, replies) and when to adjust.

Output: the sequence plan as a table, then each email with a subject line, preview text and body, then the tracking notes.`,
  },

  // ---------------------------------------------------------------------------
  // Editing & rewriting
  // ---------------------------------------------------------------------------
  {
    id: "write-tighten-draft",
    title: "Tighten a draft without changing my voice",
    category: "Editing & rewriting",
    level: "Beginner",
    summary:
      "Cuts filler and fixes clarity in your writing while keeping your tone and meaning intact.",
    tags: ["editing", "clarity", "concise"],
    prompt: `Edit my draft to make it tighter and clearer, without changing my voice.

Draft: [paste it]
What it is: [e.g. "blog post", "LinkedIn post", "email to a client"]
Target length: [e.g. "cut by about 30%", or "same length, just clearer"]
Keep: [phrases, jokes or terms you want left alone]

Please:
1. Cut filler words and phrases (e.g. "really", "in order to", "it is important to note that").
2. Split long sentences. Replace vague words with specific ones from my own text.
3. Keep my meaning, facts and tone. Do not add new ideas, claims or examples.
4. Remove clichés and buzzwords, and flag any claim that sounds like it needs a source.
5. Fix spelling and grammar.

Output: the edited version, then a short list of the main changes and why, then any flagged claims.`,
  },
  {
    id: "write-rewrite-for-audience",
    title: "Rewrite technical content for a non-technical reader",
    category: "Editing & rewriting",
    level: "Intermediate",
    summary:
      "Translates developer language into plain English for clients and stakeholders, without losing accuracy.",
    tags: ["rewrite", "plain english", "audience"],
    prompt: `Rewrite this technical text for a non-technical reader.

Original text: [paste it]
Reader: [e.g. "a bakery owner who hired me", "a marketing manager"]
What they need to do or decide after reading: [e.g. "approve a hosting upgrade"]
Length: [e.g. "about the same", "half as long"]

Please:
1. Replace jargon with plain words. If a technical term must stay, explain it in one short phrase the first time.
2. Lead with what it means for them (cost, time, risk, results), then the detail.
3. Keep every fact accurate. Do not simplify so much that it becomes wrong, and do not add new claims.
4. Use short sentences and, where it helps, a short list.
5. End with the decision or action they need to take.

Output: the rewritten text, then a glossary of any terms I kept, then a list of anything that lost detail in the rewrite that I might want to add back.`,
  },
  {
    id: "write-claim-and-cliche-check",
    title: "Check a draft for unsupported claims and clichés",
    category: "Editing & rewriting",
    level: "Intermediate",
    summary:
      "Flags every claim that needs proof, every invented-sounding number and every cliché, with suggested fixes.",
    tags: ["editing", "fact check", "clichés"],
    prompt: `Review my draft for unsupported claims, shaky numbers and clichés before I publish it.

Draft: [paste it]
Sources and facts I have: [paste the real data, links or notes the draft is based on]
Where it will be published: [e.g. "portfolio case study", "LinkedIn", "proposal to a client"]

Please:
1. List every claim, number or comparison in the draft. For each, say whether it is supported by my sources, partly supported, or unsupported.
2. For unsupported ones, suggest a fix: add a source, soften it to what I can prove, or cut it. Do not make up a source.
3. Flag numbers that look rounded, inflated or missing context (e.g. "3x faster" without saying than what).
4. List clichés and buzzwords (e.g. "game-changer", "seamless", "cutting-edge", "passionate") and give a plain alternative using my own facts.
5. Flag anything that could break a client NDA or name someone without permission.

Output: a table with columns Line | Issue | Type (claim, number, cliché, privacy) | Suggested fix, then a cleaned-up version of the draft.`,
  },
  {
    id: "write-voice-style-guide",
    title: "Build a personal writing style guide from my samples",
    category: "Editing & rewriting",
    level: "Advanced",
    summary:
      "Analyses your best writing and turns it into a style guide and reusable prompt block for future drafts.",
    tags: ["style guide", "voice", "system"],
    prompt: `Help me build a personal writing style guide from samples of my own writing.

Samples: [paste 3 to 6 pieces you wrote and like, across formats if possible]
Pieces I do not like: [paste 1 or 2 that do not sound like you, and say why]
Where I write: [e.g. "blog, LinkedIn, client emails, proposals"]
Audience: [who reads you most]
Words or habits I want to avoid: [e.g. "em dashes", "starting with So", "exclamation marks"]

Please:
1. Describe my voice in plain terms: sentence length, formality, humour, use of first person, how I open and close, how technical I get.
2. List 8 to 12 rules with a short example from my samples for each (e.g. "use one concrete number per paragraph", "no rhetorical questions").
3. List words, phrases and patterns to avoid, including clichés and anything from my do-not list.
4. Note how the voice should shift per format (blog, social, client email, proposal) while staying recognisably mine.
5. Write a compact "voice block" of under 150 words that I can paste at the top of any writing prompt.
6. Test it: rewrite one paragraph from the pieces I do not like using the guide, and explain what changed.
7. Base everything on my samples. Do not invent traits I do not show.

Output: the voice description, the rules with examples, the avoid list, the per-format notes, the voice block, and the test rewrite.`,
  },
];
