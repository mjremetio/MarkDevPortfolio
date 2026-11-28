// Business and automation prompts library for the /prompts page.
// Original prompts written for pasting into Claude, ChatGPT or Claude Code.
// Placeholders in [square brackets] are meant to be replaced before sending.

export type AutomationCategory =
  | "n8n workflows"
  | "Zapier & Make"
  | "Lead generation"
  | "CRM & sales ops"
  | "Email & follow-ups"
  | "AI agents in workflows"
  | "Reporting & dashboards"
  | "Ops & admin";

export interface AutomationPrompt {
  id: string; // kebab-case, unique, prefixed with "auto-"
  title: string; // short, sentence case, starts with a verb
  category: AutomationCategory;
  level: "Beginner" | "Intermediate" | "Advanced";
  summary: string; // one sentence: what it gets you
  tags: string[]; // 2-4 short lowercase tags
  prompt: string; // the full prompt, ready to paste
}

export const AUTOMATION_CATEGORIES: AutomationCategory[] = [
  "n8n workflows",
  "Zapier & Make",
  "Lead generation",
  "CRM & sales ops",
  "Email & follow-ups",
  "AI agents in workflows",
  "Reporting & dashboards",
  "Ops & admin",
];

export const AUTOMATION_PROMPTS: AutomationPrompt[] = [
  // ---------------------------------------------------------------------------
  // n8n workflows
  // ---------------------------------------------------------------------------
  {
    id: "auto-n8n-first-workflow",
    title: "Turn a manual task into your first n8n workflow",
    category: "n8n workflows",
    level: "Beginner",
    summary:
      "Takes a repetitive task you do by hand and maps it to a simple n8n workflow you can build in an afternoon.",
    tags: ["n8n", "basics", "no-code"],
    prompt: `Help me automate a task I do by hand, using n8n.

The task, step by step: [e.g. "every morning I copy new form responses from Google Sheets, check the email, and post a summary in Slack"]
Tools involved: [e.g. Google Sheets, Gmail, Slack]
How often it happens: [e.g. "10-20 times a day"]
n8n setup: [n8n Cloud / self-hosted, version if known]

Please:
1. Break the task into trigger, steps and output in plain English.
2. Pick the trigger node (Schedule, Webhook, or an app trigger) and explain why it fits better than the others.
3. List each node in order with the settings I need to fill in, and the credentials each one needs.
4. Explain how data moves between nodes: what an item is, and how to reference a field from an earlier node with an expression.
5. Tell me how to test it safely with a few sample items before turning it on, and how to check the execution log if something fails.

Output: a table with columns Node | Type | Config | On error, followed by a short testing checklist.`,
  },
  {
    id: "auto-n8n-node-by-node-design",
    title: "Design an n8n workflow node by node",
    category: "n8n workflows",
    level: "Intermediate",
    summary:
      "Plans a full n8n workflow with triggers, branches, error paths and retries before you drag a single node.",
    tags: ["n8n", "workflow design", "error handling"],
    prompt: `Design an n8n workflow for this process, node by node, before I build it.

Process goal: [e.g. "when a Stripe payment succeeds, create the customer in HubSpot, send a welcome email and notify the team in Slack"]
Trigger: [webhook, schedule, app event]
Systems and APIs: [list them, with any rate limits you know]
Volume: [e.g. "about 300 events a day, spikes of 50 a minute"]
What must never happen: [e.g. "a customer gets two welcome emails", "a failed step goes unnoticed"]

Please:
1. Lay out every node in order, including IF and Switch branches, Merge nodes, and any Loop Over Items or batching.
2. For each node, give the exact config: operation, key fields, expressions that map data from earlier nodes, and credentials needed.
3. Set error behaviour per node: Retry On Fail with attempts and wait time, Continue On Fail with a handled error branch, or stop the workflow. Explain each choice.
4. Make it idempotent: how the workflow detects an event it has already processed (e.g. a lookup on the event ID before creating records).
5. Add an Error Trigger workflow that alerts the team with the execution link and the failing item.
6. Write test cases: the normal path, a duplicate event, a downstream API returning 429 or 500, and a payload with missing fields.

Output: a table with columns Node | Type | Config | On error, then the error workflow design and the test cases.`,
  },
  {
    id: "auto-n8n-error-handling",
    title: "Add retries, alerts and a dead-letter queue to n8n",
    category: "n8n workflows",
    level: "Intermediate",
    summary:
      "Hardens an existing n8n workflow so failures retry sensibly, alert a human and never lose data silently.",
    tags: ["n8n", "error handling", "reliability"],
    prompt: `My n8n workflow fails sometimes and I only find out later. Help me make it reliable.

Workflow: [paste the exported workflow JSON, or describe the nodes in order]
Recent failures: [paste error messages from the execution log]
Where alerts should go: [Slack channel, email, Telegram]
How bad a missed item is: [e.g. "a missed order means a customer doesn't get their product"]

Please:
1. Classify each failure as temporary (timeouts, 429, 503) or permanent (bad data, 400, auth expired).
2. For temporary errors, set Retry On Fail with attempt counts and wait times that respect each API's rate limits.
3. For permanent errors, route the failed item to a dead-letter store (a Google Sheet, a database table or a Data Table) with the error message, the input data and a timestamp.
4. Build an Error Trigger workflow that sends an alert with the workflow name, failing node, error and execution URL. Group repeated alerts so one outage doesn't send 200 messages.
5. Add a simple replay path: a separate workflow that reprocesses items from the dead-letter store once fixed.
6. List test cases to trigger each failure type on purpose.

Output: a table with columns Node | Error type | Retry settings | On error, the dead-letter store schema, the alert message template and the test cases.`,
  },
  {
    id: "auto-n8n-production-self-host",
    title: "Plan a production self-hosted n8n setup",
    category: "n8n workflows",
    level: "Advanced",
    summary:
      "Designs a self-hosted n8n deployment with queue mode, workers, Postgres, backups and secure credentials.",
    tags: ["n8n", "self-hosting", "devops"],
    prompt: `Plan a production-ready self-hosted n8n setup.

Current setup: [e.g. "single Docker container with SQLite on a VPS"]
Load: [e.g. "40 active workflows, about 20k executions a day, some long AI calls"]
Hosting: [VPS provider, Kubernetes, Docker Compose]
Team: [who builds workflows, who maintains the server]
Requirements: [e.g. "no lost webhooks during deploys", "daily backups", "SSO"]

Please:
1. Recommend an architecture: main instance, queue mode with Redis, separate worker containers, webhook processors if needed, and Postgres instead of SQLite. Explain when each part is worth it.
2. Give a Docker Compose file (or Kubernetes outline) with the key environment variables: encryption key, database, queue settings, execution data pruning and timezone.
3. Cover security: HTTPS with a reverse proxy, protecting the editor behind auth, keeping N8N_ENCRYPTION_KEY backed up and secret, and limiting which nodes can run code or shell commands.
4. Cover backups: Postgres dumps, workflow and credential exports to version control (without secrets in plain text), and a tested restore procedure.
5. Cover upgrades: how to test a new n8n version on staging first and roll back.
6. Add monitoring: health checks, queue length, failed execution rate and disk usage.

Output: an architecture summary, the Compose file, a security checklist, the backup and restore runbook, and the upgrade steps.`,
  },

  // ---------------------------------------------------------------------------
  // Zapier & Make
  // ---------------------------------------------------------------------------
  {
    id: "auto-zapier-simple-zap",
    title: "Plan a simple zap step by step",
    category: "Zapier & Make",
    level: "Beginner",
    summary:
      "Maps a small automation to Zapier triggers, filters and actions, and points out where it could break.",
    tags: ["zapier", "basics", "no-code"],
    prompt: `Help me set up a zap in Zapier for a simple automation.

What I want: [e.g. "when someone books a call on Calendly, add them to my Google Sheet and send me a Slack message"]
Apps: [list them]
Zapier plan: [Free / Starter / Professional]

Please:
1. Pick the trigger app and event, and explain whether it's instant or polling and what that means for delay.
2. List each action step with the fields to map from the trigger.
3. Add a Filter or Paths step if some records should be skipped or handled differently.
4. Point out anything my plan doesn't support (multi-step zaps, Paths, premium apps) and a workaround.
5. Estimate tasks used per month at my volume.
6. Tell me how to test each step with real sample data and what to check in Zap History if it fails.

Output: a numbered list of steps with fields to map, the monthly task estimate and a short testing checklist.`,
  },
  {
    id: "auto-choose-automation-platform",
    title: "Choose between Zapier, Make and n8n",
    category: "Zapier & Make",
    level: "Beginner",
    summary:
      "Compares the three main automation tools for your specific workflows, volume and budget, and recommends one.",
    tags: ["zapier", "make", "n8n"],
    prompt: `Help me choose an automation platform for my business.

What I want to automate: [list 3-5 workflows in a sentence each]
Monthly volume: [e.g. "about 5,000 runs a month, each with 4-6 steps"]
Apps I use: [list them]
Technical skill on the team: [e.g. "nobody codes", "one developer part time"]
Budget and constraints: [e.g. "under 50 USD a month", "data must stay in the EU"]

Please:
1. Compare Zapier, Make and n8n (Cloud and self-hosted) on: pricing model (tasks, operations or executions), app coverage for my list, branching and loops, error handling, AI features, and hosting or data location.
2. Estimate the monthly cost of each for my volume, showing how you counted.
3. Point out which of my workflows would be awkward or expensive on each platform.
4. Recommend one, and say when I'd outgrow it.
5. Note what's hard to move later if I change my mind.

Output: a comparison table, a cost estimate per platform, the recommendation in 3-4 sentences, and a short "outgrow it when" list.`,
  },
  {
    id: "auto-make-scenario-routers",
    title: "Design a Make scenario with routers and iterators",
    category: "Zapier & Make",
    level: "Intermediate",
    summary:
      "Plans a Make scenario that splits, loops over and recombines data correctly, with error handlers on each route.",
    tags: ["make", "scenarios", "data mapping"],
    prompt: `Design a Make (formerly Integromat) scenario for this process.

Process: [e.g. "every hour, get new Shopify orders, split line items, update stock in Airtable, and send a summary to Slack"]
Apps: [list them]
Data shape: [paste a sample payload, with fake values]
Volume and plan: [e.g. "200 orders a day, Core plan"]

Please:
1. Lay out the modules in order, including Routers with filters on each route, Iterators to split arrays, and Aggregators to combine results back.
2. For each module, give the key settings and the mapping from earlier modules.
3. Add error handlers per module (Resume, Ignore, Break with retries, Rollback, Commit) and explain each choice.
4. Estimate operations per run and per month, and suggest changes to reduce them.
5. Make it safe to re-run: how to avoid processing the same order twice.
6. Write test cases: an order with one item, many items, a refunded order and an API error.

Output: a table with columns Module | Type | Config | On error, the operations estimate and the test cases.`,
  },
  {
    id: "auto-convert-zap-to-n8n",
    title: "Convert a Zapier zap to an n8n workflow",
    category: "Zapier & Make",
    level: "Advanced",
    summary:
      "Migrates a zap to n8n with matching behaviour, data mapping and error handling, plus a safe cutover plan.",
    tags: ["zapier", "n8n", "migration"],
    prompt: `Help me move a Zapier zap to n8n without breaking anything.

The zap: [list every step: trigger, filters, paths, formatter steps, actions, with the field mappings]
Why we're moving: [e.g. "task costs", "need code steps", "self-hosting"]
n8n setup: [n8n Cloud / self-hosted]
Volume: [runs per day]

Please:
1. Map each Zapier step to an n8n node: trigger to trigger, Filter to IF, Paths to Switch, Formatter to Set or Code, Looping by Zapier to n8n's native item handling.
2. Explain the key behaviour differences: n8n runs each node once per item, polling intervals differ, and Zapier's auto-retry and deduplication don't come for free.
3. Rebuild the deduplication Zapier did for polling triggers, so the n8n workflow doesn't process old records on first run.
4. Add error handling that matches or beats Zapier's: retries, an error workflow and alerts.
5. Plan the cutover: run both in parallel with n8n writing to a test destination, compare outputs for a few days, then switch and turn off the zap. Include rollback.
6. Write test cases that compare the zap's output and the workflow's output for the same input.

Output: a table with columns Zapier step | n8n node | Config | On error, then the cutover plan and test cases. If useful, include the n8n workflow as importable JSON.`,
  },

  // ---------------------------------------------------------------------------
  // Lead generation
  // ---------------------------------------------------------------------------
  {
    id: "auto-lead-capture-routing",
    title: "Route form leads into your CRM with consent",
    category: "Lead generation",
    level: "Beginner",
    summary:
      "Sends website form leads into your CRM and notifies the team fast, while recording consent properly.",
    tags: ["lead capture", "forms", "consent"],
    prompt: `Help me set up an automation that captures leads from my website form.

Form tool: [e.g. Webflow forms, Typeform, Tally, Gravity Forms, a custom form]
CRM: [e.g. HubSpot, Pipedrive, GoHighLevel, Airtable]
Automation tool: [n8n / Zapier / Make]
Who needs to know: [e.g. "sales channel in Slack within 5 minutes"]
Region of my leads: [e.g. "mostly US and EU"]

Please:
1. List the form fields to collect, keeping it short. Include a separate, unticked marketing consent checkbox, and say why it must be optional and separate from the main submit.
2. Map each field to a CRM property, and store consent status, the consent wording shown, the timestamp and the source page.
3. Design the steps: trigger on submission, check if the contact already exists, create or update, assign an owner, and notify the team.
4. Handle bad data: fake emails, spam submissions (honeypot field or captcha) and missing fields.
5. Only add people to marketing emails if they ticked consent. Everyone else gets only the reply they asked for.
6. Give test cases: a new lead, an existing contact, consent ticked, consent not ticked and a spam submission.

Output: a field mapping table (Form field | CRM property | Required), the step list, and the test cases.`,
  },
  {
    id: "auto-lead-enrichment-pipeline",
    title: "Build a lead enrichment pipeline",
    category: "Lead generation",
    level: "Intermediate",
    summary:
      "Adds company and role data to new leads from permitted sources, with caching, cost limits and clear fallbacks.",
    tags: ["enrichment", "leads", "apis"],
    prompt: `Design an automation that enriches new leads with company and role data.

Where leads come from: [e.g. "inbound demo form, webinar signups"]
Data I want to add: [e.g. "company size, industry, country, job title seniority, website tech stack"]
Enrichment sources I'm considering: [e.g. Clearbit, Apollo API, Hunter, the company's own website, an LLM summary of the homepage]
Automation tool and CRM: [e.g. "n8n and HubSpot"]
Budget: [e.g. "max 100 USD a month on enrichment credits"]

Please:
1. Design the pipeline: trigger on new lead, extract the email domain, skip free email domains (gmail, outlook), check a cache for the domain, call the enrichment API, and write results to the CRM.
2. Use only official APIs and data sources whose terms allow this use. No scraping LinkedIn or any site that forbids it, and no bought lists.
3. Add cost controls: cache by domain, a daily cap on API calls, and only enrich leads that pass a basic qualification check.
4. Handle partial or failed results: which fields stay empty, and how to mark a lead as "enrichment failed" for retry.
5. Note privacy duties: tell people in the privacy policy that data is enriched, and how to delete enriched data if someone asks.
6. Write test cases: a business email, a free email, an unknown domain, an API timeout and a repeat domain hitting the cache.

Output: a table with columns Node | Type | Config | On error, a field mapping table and the test cases.`,
  },
  {
    id: "auto-lead-scoring-rules",
    title: "Write lead scoring rules you can automate",
    category: "Lead generation",
    level: "Intermediate",
    summary:
      "Turns what your best customers have in common into a points-based lead score your CRM or workflow can calculate.",
    tags: ["lead scoring", "qualification", "sales"],
    prompt: `Help me design a lead scoring model I can run automatically.

My ideal customer: [e.g. "B2B SaaS companies, 20-200 staff, in the US or UK, buyer is head of ops"]
Data I have on each lead: [list fields: company size, title, source, pages visited, emails opened, demo requested]
Past results: [e.g. "of 400 leads last quarter, 30 became customers" and anything you know about those 30]
Where the score lives: [CRM property, n8n workflow, spreadsheet]

Please:
1. Split scoring into fit (who they are) and intent (what they've done), and explain why they should be separate.
2. Propose point values for each signal, including negative points (student emails, competitors, unsubscribes).
3. Add score decay so old activity counts less over time.
4. Set thresholds: what score makes a lead marketing qualified, sales qualified, or not a fit, and what happens at each.
5. Explain how to check the model against past leads: what share of customers would have scored above the threshold.
6. Write the scoring logic as a formula or as JSON rules my tool can use.
7. Give test cases: 5 sample leads with their expected scores.

Output: a scoring table (Signal | Type | Points | Reason), the thresholds and actions, the rules as JSON, and the test leads with expected scores.`,
  },
  {
    id: "auto-inbound-lead-routing-system",
    title: "Design an inbound lead routing system",
    category: "Lead generation",
    level: "Advanced",
    summary:
      "Routes every inbound lead to the right rep within minutes, with round robin, territories, dedupe and SLA alerts.",
    tags: ["lead routing", "sales ops", "sla"],
    prompt: `Design an automated lead routing system for my sales team.

Lead sources: [e.g. "demo form, chat, partner referrals, event uploads"]
Team: [e.g. "6 reps: 2 enterprise, 4 SMB, split by region"]
Routing rules today: [describe, or "a manager assigns by hand"]
CRM and automation tool: [e.g. "Salesforce and n8n", "HubSpot workflows"]
Target response time: [e.g. "first contact within 15 minutes in working hours"]

Please:
1. Define the routing order: dedupe and match to existing accounts first (route to the account owner), then segment by size and region, then round robin within the segment.
2. Handle edge cases: reps on leave or at capacity, out-of-hours leads, leads from existing customers, and partner-sourced leads.
3. Design the round robin so it is fair over time and survives a workflow restart (store the pointer somewhere durable).
4. Add SLA tracking: start a timer on assignment, alert the rep at 10 minutes, escalate to the manager at 30, and reassign if untouched.
5. Log every routing decision with the reason, so disputes can be checked.
6. Write test cases for each rule and edge case.

Output: a routing decision table (Condition | Route to | Fallback), a table with columns Node | Type | Config | On error, the SLA escalation rules and the test cases.`,
  },

  // ---------------------------------------------------------------------------
  // CRM & sales ops
  // ---------------------------------------------------------------------------
  {
    id: "auto-crm-field-cleanup",
    title: "Plan your CRM fields and clean up the mess",
    category: "CRM & sales ops",
    level: "Beginner",
    summary:
      "Audits the fields in your CRM, cuts the clutter and standardises the ones that matter for reporting and automation.",
    tags: ["crm", "data hygiene", "fields"],
    prompt: `My CRM has too many fields and the data is inconsistent. Help me clean it up.

CRM: [e.g. HubSpot, Pipedrive, Zoho, GoHighLevel]
Current fields: [paste the list of contact, company and deal properties, with how often each is filled]
What we report on: [e.g. "pipeline by source, win rate by rep, revenue by industry"]
Automations that use fields: [list any]

Please:
1. Group fields into keep, merge, and retire, based on whether they're used in reports, automations or daily work.
2. For fields to keep, recommend the right type (dropdown instead of free text where possible) and the allowed values.
3. Mark which fields should be required at which stage, so reps aren't asked for everything up front.
4. Write a cleanup plan: export a backup first, map old values to new ones, bulk update, then hide retired fields before deleting them.
5. Check that no automation or report breaks when a field is changed or retired.

Output: a table with columns Field | Object | Action | New type | Allowed values | Required at, then the cleanup steps in order.`,
  },
  {
    id: "auto-crm-pipeline-stages",
    title: "Design CRM pipeline stages with exit criteria",
    category: "CRM & sales ops",
    level: "Intermediate",
    summary:
      "Defines deal stages based on what the buyer has done, with clear exit criteria, probabilities and automations per stage.",
    tags: ["pipeline", "crm", "sales process"],
    prompt: `Help me design the deal pipeline stages in my CRM.

What we sell and typical deal size: [e.g. "web development projects, 5k to 40k USD"]
Sales cycle: [e.g. "2-8 weeks, usually a call, a proposal, then a contract"]
Current stages: [list them, or "none"]
Problems: [e.g. "deals sit in 'Proposal' forever", "forecast is always wrong"]
CRM: [e.g. HubSpot, Pipedrive]

Please:
1. Propose 5-7 stages named after buyer actions, not seller activity (e.g. "Requirements confirmed" instead of "Call done").
2. For each stage give clear exit criteria: what must be true and recorded before a deal can move forward.
3. Set a win probability per stage and explain how to adjust it from our real data later.
4. Set a maximum days-in-stage for each, and what happens when a deal goes past it (task for the owner, alert to the manager).
5. List the automation per stage: tasks created, emails or templates suggested, fields required.
6. Define closed lost reasons as a dropdown so we can learn from them.

Output: a table with columns Stage | Exit criteria | Probability | Max days | Automations | Required fields, plus the lost reasons list.`,
  },
  {
    id: "auto-deal-stage-automations",
    title: "Automate tasks and handoffs on deal stage changes",
    category: "CRM & sales ops",
    level: "Intermediate",
    summary:
      "Builds the automations that fire when a deal moves stage, from task creation to a clean handoff to delivery.",
    tags: ["crm", "handoff", "automation"],
    prompt: `Design automations that run when deals change stage in my CRM.

CRM and automation tool: [e.g. "Pipedrive with Make", "HubSpot workflows"]
Pipeline stages: [list them]
What happens by hand today at each stage: [e.g. "after Won, I create a project in ClickUp, a folder in Drive, and send an onboarding email"]
Other tools involved: [project management, invoicing, docs, Slack]

Please:
1. List the trigger for each automation (stage entered, stage left, deal won, deal lost) and the actions in order.
2. Design the won-deal handoff: create the project, the shared folder and the first invoice, and post a handoff summary with key deal fields to the delivery team.
3. Check required data before acting, and stop with a task for the owner if something is missing instead of creating half-filled records.
4. Prevent duplicates if a deal is moved back and forward between stages.
5. Add error handling and a notification if any downstream tool fails.
6. Write test cases: normal win, win with missing fields, a deal moved back a stage, and a lost deal.

Output: a table with columns Trigger | Node | Type | Config | On error, the handoff message template and the test cases.`,
  },
  {
    id: "auto-crm-two-way-sync",
    title: "Design a two-way sync between your CRM and another tool",
    category: "CRM & sales ops",
    level: "Advanced",
    summary:
      "Keeps records in sync both ways without loops, overwrites or duplicates, with a clear rule for who wins a conflict.",
    tags: ["sync", "crm", "data integrity"],
    prompt: `Design a two-way sync between my CRM and another system.

System A: [e.g. HubSpot]
System B: [e.g. Airtable, a Postgres database, an ERP, a billing tool]
Records to sync: [e.g. "companies and contacts, plus subscription status from B"]
Who edits what: [e.g. "sales edits contact details in A, finance edits billing fields in B"]
Automation tool: [n8n / Make / custom code]
Volume: [records and changes per day]

Please:
1. Decide the source of truth per field, not per record, and write it as a field ownership table.
2. Pick a stable shared ID and store it on both sides.
3. Prevent sync loops: skip updates made by the sync user, or compare a hash of the synced fields before writing.
4. Handle conflicts when both sides change the same field between runs, using timestamps and the ownership table.
5. Handle creates, deletes and merges on each side, and decide whether deletes sync or just flag.
6. Design the initial backfill and matching of existing records, with a review list for uncertain matches.
7. Add monitoring: a daily reconciliation that counts mismatches and alerts if drift grows.
8. Write test cases for each of the above.

Output: the field ownership table (Field | Owner | Direction | Conflict rule), a table with columns Node | Type | Config | On error, and the test cases.`,
  },

  // ---------------------------------------------------------------------------
  // Email & follow-ups
  // ---------------------------------------------------------------------------
  {
    id: "auto-inquiry-follow-up-sequence",
    title: "Write a follow-up sequence for new inquiries",
    category: "Email & follow-ups",
    level: "Beginner",
    summary:
      "Creates a short, timed follow-up sequence for people who contacted you, so no inquiry is left without a reply.",
    tags: ["follow-up", "email", "sequences"],
    prompt: `Write a follow-up email sequence for people who contact my business.

Business and offer: [e.g. "freelance web developer, builds sites for small clinics"]
How inquiries arrive: [contact form, email, chat]
Goal of the sequence: [e.g. "book a 20-minute call"]
Tone: [e.g. "friendly and direct, no hype"]
Tool: [e.g. HubSpot sequences, GoHighLevel, n8n with Gmail]

Please:
1. Propose 3-4 emails with timing (e.g. instant, day 2, day 5, day 10), and say why that spacing fits.
2. Write each email: subject line, a short body under 120 words, and one clear call to action.
3. Stop the sequence as soon as they reply or book, and say how to set that in my tool.
4. Make the first email a real answer to their inquiry, not just "thanks for reaching out".
5. Add a polite final email that closes the loop without guilt-tripping.

Output: a table with columns Step | Send at | Subject | Goal, then the full text of each email.`,
  },
  {
    id: "auto-compliant-cold-outreach",
    title: "Plan a compliant cold outreach sequence",
    category: "Email & follow-ups",
    level: "Intermediate",
    summary:
      "Builds a small, targeted B2B outreach sequence that follows CAN-SPAM and GDPR basics and respects opt-outs.",
    tags: ["outreach", "can-spam", "gdpr"],
    prompt: `Help me plan a cold email outreach sequence that is legal and respectful.

Who I'm contacting: [e.g. "operations managers at logistics companies in the US and Germany"]
How I found them: [e.g. "public company websites, people I met at an event", never a bought list]
My offer: [one or two sentences]
Volume: [e.g. "30 new contacts a week"]
Sending tool: [e.g. Instantly, Lemlist, HubSpot, n8n with a dedicated domain]

Please:
1. Explain the CAN-SPAM basics for US contacts (honest subject and sender, a physical postal address, a clear way to opt out, honour opt-outs within 10 business days) and the GDPR basics for EU contacts (a legitimate interest you can justify, telling them where you got their data, easy objection, and not keeping data longer than needed). Note that rules differ by country and this isn't legal advice.
2. Say which contacts I should not email at all (personal emails without a relationship, anyone who opted out, bought or scraped lists).
3. Write a 3-step sequence with timing, each email short, personal and specific to their business, with an unsubscribe line in every email.
4. Set up automatic suppression: replies of "stop" or "unsubscribe" and bounces go on a do-not-contact list that every future campaign checks.
5. Keep volume low enough to protect the domain, and say what bounce and complaint rates mean I should stop.

Output: a compliance checklist, the sequence table (Step | Send at | Subject | Purpose), the full email text, and the suppression rules.`,
  },
  {
    id: "auto-reply-detection-stop-rules",
    title: "Stop sequences on replies, out-of-office and opt-outs",
    category: "Email & follow-ups",
    level: "Intermediate",
    summary:
      "Classifies incoming replies so sequences pause, stop or resume correctly and opt-outs are honoured everywhere.",
    tags: ["reply handling", "email", "unsubscribe"],
    prompt: `Design the reply handling for my email sequences so nobody gets an email they shouldn't.

Sequence tool: [e.g. HubSpot, Lemlist, a custom n8n setup with Gmail]
Where replies land: [shared inbox, each rep's inbox]
Reply types we get: [e.g. "interested, not now, wrong person, out of office, unsubscribe, angry"]
CRM: [where contact status lives]

Please:
1. Define reply categories and the action for each: stop and notify the owner, pause until a date (out of office with a return date), stop and add to suppression list (unsubscribe or complaint), or update the contact (wrong person, with a referral).
2. Design the classification: simple keyword rules first, then an optional LLM step that returns JSON with category, confidence and return date. Low confidence goes to a human.
3. Make opt-outs global: one unsubscribe stops every sequence and campaign for that address, and is synced to the CRM and sending tool.
4. Handle bounces: hard bounces stop and mark the email invalid; soft bounces retry a limited number of times.
5. Log every action for audit.
6. Write test cases with sample replies for each category, including tricky ones like "please remove me, thanks".

Output: a table with columns Category | Detection rule | Action | Sync to, the JSON schema for the classifier output and the test replies with expected categories.`,
  },
  {
    id: "auto-email-deliverability-setup",
    title: "Check your email deliverability setup",
    category: "Email & follow-ups",
    level: "Beginner",
    summary:
      "Walks you through SPF, DKIM, DMARC and sending habits so your automated emails land in the inbox, not spam.",
    tags: ["deliverability", "dns", "email"],
    prompt: `My automated emails keep landing in spam. Help me check my setup.

Sending domain: [e.g. "mail.mybusiness.com" or "mybusiness.com"]
Tools that send email for me: [e.g. Google Workspace, HubSpot, Mailchimp, Postmark, n8n via SMTP]
Current DNS records: [paste SPF, DKIM and DMARC records if you have them, or say "not sure"]
What I send and how much: [e.g. "transactional receipts, plus a weekly newsletter to 3,000 subscribers"]

Please:
1. Explain SPF, DKIM and DMARC in plain English and what each protects.
2. Check my records, or write the records I need for each sending tool. Make sure SPF stays within the 10 lookup limit.
3. Recommend a DMARC rollout: start at p=none with reports, then move to quarantine and reject once reports look clean.
4. Suggest separating transactional and marketing email (different subdomains or streams).
5. List sending habits that matter: only email people who opted in, include an unsubscribe link and a one-click unsubscribe header for bulk mail, remove bounces, and avoid sudden volume spikes.
6. Give free tools to test the result.

Output: a checklist with status (OK, fix, missing), the DNS records to add, and the DMARC rollout steps.`,
  },

  // ---------------------------------------------------------------------------
  // AI agents in workflows
  // ---------------------------------------------------------------------------
  {
    id: "auto-ai-classify-and-route",
    title: "Classify and route incoming messages with an LLM",
    category: "AI agents in workflows",
    level: "Intermediate",
    summary:
      "Adds an LLM step that reads incoming emails or tickets, returns structured JSON and routes each one to the right place.",
    tags: ["llm", "classification", "routing"],
    prompt: `Add an LLM step to my workflow that classifies incoming messages and routes them.

Message source: [e.g. "support inbox via Gmail trigger", "website chat", "form submissions"]
Categories and where each goes: [e.g. "billing to finance channel, bug to Linear, sales lead to CRM, spam to archive"]
Automation tool and model: [e.g. "n8n with the OpenAI or Anthropic node"]
Volume: [messages per day]

Please:
1. Write the system prompt for the classifier: categories with short definitions and one example each, and an instruction to use "unclear" rather than guess.
2. Define a strict JSON output: category, confidence (0 to 1), short summary, urgency, and extracted fields (order number, email). Give the JSON Schema and use the tool's structured output option.
3. Validate the output in the next node. If the JSON is invalid or confidence is below a threshold, route to a human review queue.
4. Strip or mask sensitive data the model doesn't need before sending it.
5. Estimate cost per message and per month at my volume.
6. Write 10 test messages with expected categories, including edge cases (two topics in one email, a different language, an angry customer).

Output: the system prompt, the JSON Schema, a table with columns Node | Type | Config | On error, the cost estimate and the test cases.`,
  },
  {
    id: "auto-ai-agent-node-guardrails",
    title: "Design an AI agent node with tools and guardrails",
    category: "AI agents in workflows",
    level: "Advanced",
    summary:
      "Specifies an agent step in n8n or similar, with a tight tool set, permission limits, budget caps and safe failure.",
    tags: ["ai agents", "tools", "guardrails"],
    prompt: `Design an AI agent step inside an automation workflow, with tools and guardrails.

What the agent should do: [e.g. "answer customer questions about orders using our order database and help docs, and draft refunds for approval"]
Automation tool: [e.g. "n8n AI Agent node", "Make AI agent", "custom code"]
Systems the agent may use: [list APIs, databases, docs]
Things it must never do: [e.g. "issue refunds over 50 USD", "share another customer's data", "send emails without approval"]

Please:
1. Define the smallest tool set needed. For each tool give: name, description written for the model (when to use it and when not to), input JSON Schema and what it returns.
2. Make tools safe by design: read-only where possible, scoped to the current customer, and writes that only create drafts for approval.
3. Write the agent's system prompt: role, goal, tone, rules, and what to do when unsure (hand off to a human).
4. Add guardrails outside the model: a maximum number of tool calls per run, a token or cost cap, a timeout, input checks for prompt injection in customer text, and output checks before anything is sent.
5. Choose memory: what the agent remembers within a conversation and what it must not store.
6. Log every tool call and decision for review.
7. Write test cases: a normal question, a request for someone else's data, a refund over the limit, an injection attempt in the message, and a tool that times out.

Output: the tool table (Tool | Description | Inputs | Side effects), the system prompt, the guardrail list, a table with columns Node | Type | Config | On error, and the test cases.`,
  },
  {
    id: "auto-ai-human-approval-step",
    title: "Add a human approval step before AI actions",
    category: "AI agents in workflows",
    level: "Intermediate",
    summary:
      "Puts a human check between an AI draft and anything that leaves the building, with a fast approve, edit or reject flow.",
    tags: ["human in the loop", "approval", "ai"],
    prompt: `Add a human approval step to my workflow so AI output is checked before it's sent or saved.

What the AI produces: [e.g. "reply drafts to support emails", "social posts", "CRM updates from call notes"]
Where approvers work: [Slack, email, Teams, a simple web form]
Automation tool: [e.g. n8n, Make]
How fast approval is needed: [e.g. "within 2 hours in working hours"]

Please:
1. Design the approval message: the original input, the AI draft, the reason or sources, and buttons for approve, edit and reject.
2. Use the tool's wait feature (n8n Wait node with a resume webhook, Slack interactive buttons, or a form) and explain how the workflow resumes.
3. Handle each outcome: approve sends as is, edit sends the edited version, reject logs the reason and notifies the owner.
4. Handle timeouts: remind after a set time, escalate, and never auto-send on timeout.
5. Secure the approval links so only the right people can approve, and links expire.
6. Log the decision, approver and final text, and use rejections to improve the prompt later.
7. Write test cases for approve, edit, reject, timeout and a link clicked twice.

Output: a table with columns Node | Type | Config | On error, the approval message template and the test cases.`,
  },
  {
    id: "auto-ai-step-evaluation",
    title: "Test and evaluate an AI step before trusting it",
    category: "AI agents in workflows",
    level: "Advanced",
    summary:
      "Builds a repeatable test set and scoring method for an AI step, so you can change prompts or models without guessing.",
    tags: ["evaluation", "testing", "llm"],
    prompt: `Help me build an evaluation for an AI step in my workflow.

The AI step: [paste the prompt, model and output format]
What good output looks like: [e.g. "correct category, summary under 40 words, no invented order numbers"]
Real examples available: [e.g. "500 past emails with the category a human chose"]
What I want to change: [e.g. "switch to a cheaper model", "rewrite the prompt"]

Please:
1. Build a test set: how many examples, how to pick them (common cases, edge cases, known failures), and how to remove personal data.
2. Define scoring per output: exact match for categories and JSON fields, rule checks (length, format, banned phrases), and an LLM-as-judge rubric for open text, with the rubric written out.
3. Design an evaluation workflow that runs every test case, scores it, and writes results to a sheet or table with cost and latency per case.
4. Set pass thresholds that must hold before a change goes live.
5. Compare two versions side by side and show where they disagree.
6. Plan ongoing checks in production: sample a few live outputs each week for human review.

Output: the test set plan, the scoring rubric, a table with columns Node | Type | Config | On error for the evaluation workflow, the results sheet columns and the pass thresholds.`,
  },

  // ---------------------------------------------------------------------------
  // Reporting & dashboards
  // ---------------------------------------------------------------------------
  {
    id: "auto-sheet-dashboard-feed",
    title: "Feed a Google Sheets dashboard automatically",
    category: "Reporting & dashboards",
    level: "Beginner",
    summary:
      "Pulls numbers from your tools into a Google Sheet on a schedule, so a simple dashboard updates itself.",
    tags: ["google sheets", "dashboards", "scheduling"],
    prompt: `Help me build a simple dashboard in Google Sheets that updates itself.

Numbers I want to see: [e.g. "daily sales from Shopify, new leads from HubSpot, ad spend from Meta"]
Automation tool: [n8n / Zapier / Make]
How often: [e.g. "every morning at 7am"]
Who looks at it: [e.g. "me and my business partner"]

Please:
1. Design the sheet: a raw data tab per source (one row per day), and a dashboard tab with formulas and charts.
2. Design the automation: a schedule trigger, one step per source to get yesterday's numbers, and a step to append a row.
3. Avoid duplicates if the automation runs twice: update the row for that date instead of adding a new one.
4. Add the dashboard formulas: this week versus last week, month to date, and a simple trend chart.
5. Add an alert if a source returns nothing, so a broken connection doesn't look like a zero day.

Output: the sheet layout (Tab | Columns), a table with columns Node | Type | Config | On error, and the key formulas.`,
  },
  {
    id: "auto-weekly-kpi-report",
    title: "Automate a weekly KPI report",
    category: "Reporting & dashboards",
    level: "Intermediate",
    summary:
      "Collects your key numbers every week, compares them with last week and target, and sends a short readable summary.",
    tags: ["kpi", "reporting", "automation"],
    prompt: `Automate a weekly KPI report for my business.

KPIs and where each comes from: [e.g. "revenue from Stripe, new leads from HubSpot, website sessions from GA4, open tickets from Help Scout"]
Targets: [weekly targets for each KPI, if any]
Delivery: [e.g. "Slack channel every Monday 8am", "email to the leadership team"]
Automation tool: [n8n / Make / Zapier]
Time zone and week definition: [e.g. "Asia/Manila, Monday to Sunday"]

Please:
1. Define each KPI precisely: source, exact query or API call, and filters, so the number is the same every week.
2. Design the workflow: schedule trigger, parallel fetch per source, a merge, calculations (week over week change, versus target), and delivery.
3. Store each week's numbers in a table so trends are available and past reports can be rebuilt.
4. Format the message: a headline line, one line per KPI with value, change and a status marker, and a short "worth a look" section for anything off target. Optionally use an LLM to write 2-3 sentences of commentary from the numbers only, with no invented reasons.
5. Handle failures: if a source fails, send the report with that KPI marked as unavailable rather than skipping the whole report.
6. Write test cases: a normal week, a source down, a week with zero sales and the first week with no previous data.

Output: a KPI definition table (KPI | Source | Query | Target), a table with columns Node | Type | Config | On error, the message template and the test cases.`,
  },
  {
    id: "auto-metric-threshold-alerts",
    title: "Set up alerts when a metric crosses a threshold",
    category: "Reporting & dashboards",
    level: "Intermediate",
    summary:
      "Watches key numbers and alerts the right person when something breaks or spikes, without flooding the channel.",
    tags: ["alerts", "monitoring", "slack"],
    prompt: `Design automated alerts for important business metrics.

Metrics to watch: [e.g. "failed payments, signups per hour, checkout errors, ad spend per day"]
Data sources: [e.g. Stripe, a Postgres database, GA4, Meta Ads]
Who should be alerted: [e.g. "founder for payments, developer for errors"]
Automation tool and channel: [e.g. "n8n to Slack"]

Please:
1. For each metric, pick an alert rule: a fixed threshold, a percent change against the same hour last week, or a missing-data check. Explain the choice.
2. Set the check frequency and the window, avoiding alerts on tiny numbers (e.g. require a minimum volume).
3. Prevent alert floods: only alert when the state changes (OK to alert, alert to OK), and add a cooldown.
4. Write the alert message: what crossed, the current and expected values, a link to look deeper, and who owns it.
5. Add severity levels and route high severity to a direct message or phone, low severity to a channel.
6. Write test cases: a real spike, a slow drift, a data source outage, and a recovery.

Output: an alert rules table (Metric | Rule | Window | Severity | Owner), a table with columns Node | Type | Config | On error, the message template and the test cases.`,
  },
  {
    id: "auto-cross-tool-reporting-warehouse",
    title: "Combine data from many tools into one reporting store",
    category: "Reporting & dashboards",
    level: "Advanced",
    summary:
      "Designs automated syncs from your business tools into one database, so reports stop depending on manual exports.",
    tags: ["data pipeline", "reporting", "warehouse"],
    prompt: `Help me pull data from all my business tools into one place for reporting.

Tools and the data I need from each: [e.g. "Stripe: charges and subscriptions, HubSpot: deals and contacts, GA4: sessions by source, Help Scout: tickets"]
Destination: [e.g. "Postgres on Supabase", "BigQuery", "a Google Sheet for now"]
Automation tool: [n8n / Make / custom scripts / a managed connector like Airbyte]
Reporting tool: [e.g. Looker Studio, Metabase]
Freshness needed: [e.g. "daily is fine, revenue hourly"]

Please:
1. Recommend whether to build the syncs in my automation tool or use a managed connector, based on the number of sources and volume.
2. Design a raw table per source that mirrors the API data, plus a few clean reporting tables or views that join them (e.g. revenue by lead source).
3. Use incremental syncs with an updated_at cursor stored per source, and upserts on the source's ID so re-runs don't duplicate rows.
4. Handle API limits, pagination and backfills of historical data in batches.
5. Keep personal data to what reports need, restrict access, and support deleting a person's data on request.
6. Add monitoring: last successful sync per source, row counts per run, and an alert if a source goes stale.
7. Write test cases: first full load, an incremental run, a record updated at the source, and a failed run that resumes.

Output: a source table (Source | Objects | Sync method | Frequency), the table and view designs, a table with columns Node | Type | Config | On error, and the test cases.`,
  },

  // ---------------------------------------------------------------------------
  // Ops & admin
  // ---------------------------------------------------------------------------
  {
    id: "auto-employee-onboarding-checklist",
    title: "Automate a new hire onboarding checklist",
    category: "Ops & admin",
    level: "Beginner",
    summary:
      "Turns your onboarding steps into an automation that creates accounts, tasks and welcome messages on day one.",
    tags: ["onboarding", "hr", "checklists"],
    prompt: `Help me automate onboarding for new team members.

What happens today: [list the steps, e.g. "create Google account, add to Slack, share folders, send welcome email, book intro calls"]
Tools: [e.g. Google Workspace, Slack, Notion, ClickUp]
Trigger: [e.g. "a new row in the hiring sheet", "a form the manager fills in"]
Automation tool: [n8n / Zapier / Make]

Please:
1. Split the steps into ones to automate and ones that need a person, and explain why.
2. Design the workflow from the trigger: create accounts, add to the right groups based on role, create a checklist of tasks for the manager and new hire with due dates, and send the welcome message.
3. Collect only the personal data needed, and keep it out of public channels.
4. Add a matching offboarding flow that removes access on the last day.
5. Give test cases: a new developer, a new contractor with limited access, and a missing field in the form.

Output: a step table (Step | Automated or manual | Tool | Owner), a table with columns Node | Type | Config | On error, and the test cases.`,
  },
  {
    id: "auto-document-generation",
    title: "Generate proposals and contracts from a template",
    category: "Ops & admin",
    level: "Beginner",
    summary:
      "Fills a document template from CRM or form data and sends it for review, so you stop copying and pasting details.",
    tags: ["documents", "templates", "proposals"],
    prompt: `Help me automate creating documents like proposals or contracts from a template.

Document type: [e.g. "project proposal", "service agreement", "quote"]
Template location: [e.g. Google Docs, PandaDoc, a Word file]
Where the data comes from: [e.g. "HubSpot deal fields", "a Typeform"]
What happens after: [e.g. "I review it, then send it for e-signature"]
Automation tool: [n8n / Zapier / Make]

Please:
1. List the placeholders the template needs and map each to a source field.
2. Design the workflow: trigger, fetch the data, copy the template, replace placeholders, save as PDF in the right folder, and notify me for review.
3. Handle missing data: stop and tell me which fields are empty instead of producing a document with blank spots.
4. Add the review step before anything is sent to a client.
5. Name files consistently (client, document type, date) so they're easy to find.
6. Give test cases: a complete record, a record with a missing price, and a client name with special characters.

Output: a placeholder mapping table (Placeholder | Source field | Required), a table with columns Node | Type | Config | On error, and the test cases.`,
  },
  {
    id: "auto-invoice-receipt-processing",
    title: "Process invoices and receipts automatically",
    category: "Ops & admin",
    level: "Intermediate",
    summary:
      "Extracts data from incoming invoices and receipts, checks it and files it in your accounting tool with a human check for odd ones.",
    tags: ["invoices", "ocr", "accounting"],
    prompt: `Automate processing of supplier invoices and receipts.

Where documents arrive: [e.g. "an accounts@ inbox as PDF attachments", "photos uploaded to a Drive folder"]
Accounting tool: [e.g. Xero, QuickBooks, a Google Sheet]
Automation tool and extraction method: [e.g. "n8n with an LLM vision model", "a dedicated OCR API"]
Volume: [documents per month]

Please:
1. Design the flow: trigger on new document, extract fields, validate, match to a supplier, create a draft bill or expense, and file the original.
2. Define the extraction output as JSON: supplier name, invoice number, dates, currency, subtotal, tax, total, line items, and a confidence score. Give the JSON Schema.
3. Validate: line items add up to the subtotal, subtotal plus tax equals total, the date is reasonable, and the invoice number isn't a duplicate for that supplier.
4. Send anything that fails validation, has low confidence, is over an amount limit or comes from a new supplier to a human review queue.
5. Create bills as drafts only. A person approves before payment.
6. Watch for fraud signs: changed bank details or a lookalike supplier email, and flag them.
7. Write test cases: a clean PDF, a blurry photo, a foreign currency invoice, a duplicate and an invoice with changed bank details.

Output: the JSON Schema, a table with columns Node | Type | Config | On error, the validation rules and the test cases.`,
  },
  {
    id: "auto-webhook-security",
    title: "Secure the webhooks your automations receive",
    category: "Ops & admin",
    level: "Advanced",
    summary:
      "Locks down incoming webhooks with signature checks, replay protection, rate limits and safe handling of payloads.",
    tags: ["webhooks", "security", "hmac"],
    prompt: `Help me secure the webhooks that trigger my automations.

Webhook senders: [e.g. Stripe, Shopify, GitHub, a website form, a partner's system]
Receiver: [e.g. "n8n Webhook node", "Make custom webhook", "an Express or Laravel endpoint"]
What the workflows do: [e.g. "create orders, grant access, send emails"]
Current protection: [e.g. "just a long random URL"]

Please:
1. Explain why a secret URL alone isn't enough.
2. For each sender, show how to verify the signature (e.g. HMAC SHA-256 of the raw body with a shared secret), including using the raw body before parsing and a constant-time comparison. Give the code for my receiver.
3. Add replay protection: reject old timestamps and store processed event IDs to ignore duplicates.
4. For senders without signatures, add header auth or basic auth plus an IP allowlist where the sender publishes its IPs.
5. Validate the payload against a schema and reject unexpected fields or sizes before any action runs.
6. Respond quickly (acknowledge, then process asynchronously) so senders don't retry and cause duplicates.
7. Store secrets in the tool's credential store, rotate them, and never log full payloads with personal data.
8. Write test cases: a valid event, a bad signature, a replayed event, an old timestamp, an oversized body and a missing field.

Output: a sender table (Sender | Verification method | Secret location | Replay check), the verification code, a table with columns Node | Type | Config | On error, and the test cases.`,
  },
];
