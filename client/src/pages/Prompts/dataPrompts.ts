// Data and SQL prompts library for the /prompts page.
// Original prompts written for pasting into Claude, ChatGPT or Claude Code.
// Placeholders in [square brackets] are meant to be replaced before sending.

export type DataCategory =
  | "Writing queries"
  | "Slow queries & indexes"
  | "Schema design"
  | "Migrations"
  | "Analytics & reporting"
  | "Data cleaning"
  | "Spreadsheets & CSV"
  | "ORMs & APIs";

export interface DataPrompt {
  id: string; // kebab-case, unique, prefixed with "data-"
  title: string; // short, sentence case, starts with a verb
  category: DataCategory;
  level: "Beginner" | "Intermediate" | "Advanced";
  summary: string; // one sentence: what it gets you
  tags: string[]; // 2-4 short lowercase tags
  prompt: string; // the full prompt, ready to paste
}

export const DATA_CATEGORIES: DataCategory[] = [
  "Writing queries",
  "Slow queries & indexes",
  "Schema design",
  "Migrations",
  "Analytics & reporting",
  "Data cleaning",
  "Spreadsheets & CSV",
  "ORMs & APIs",
];

export const DATA_PROMPTS: DataPrompt[] = [
  // ---------------------------------------------------------------------------
  // Writing queries
  // ---------------------------------------------------------------------------
  {
    id: "data-plain-english-to-sql",
    title: "Turn a plain-English question into SQL",
    category: "Writing queries",
    level: "Beginner",
    summary:
      "Gets you a working query for a business question, written against your real tables, with each part explained.",
    tags: ["sql", "queries", "basics"],
    prompt: `Write a SQL query that answers a business question, using my actual schema.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Schema: [paste the CREATE TABLE statements for the tables involved]
Question: [e.g. "how many customers placed more than one order in the last 30 days, by country"]
Anything I already know about the data: [e.g. "orders.status can be 'paid', 'refunded' or 'pending'"]

Please:
1. Restate the question in one sentence and list any assumptions you had to make (time zone, what counts as an order, how to treat nulls).
2. Write the query using only tables and columns that exist in my schema. If something is missing, say so instead of inventing a column.
3. Use clear aliases and put each clause on its own line.
4. Explain the query clause by clause in plain English, as if to someone who knows a little SQL.
5. Point out one edge case that could make the numbers wrong (duplicates from a join, refunded orders, time zone boundaries) and show how the query handles it.

Output: the assumptions list, the SQL in a code block, then a short clause-by-clause explanation.`,
  },
  {
    id: "data-explain-query-line-by-line",
    title: "Explain an existing query line by line",
    category: "Writing queries",
    level: "Beginner",
    summary:
      "Breaks down a query you inherited so you understand what it returns, in what order it runs and where it might be wrong.",
    tags: ["sql", "learning", "code reading"],
    prompt: `Explain this SQL query to me so I can safely change it.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Query: [paste the query]
Schema, if you have it: [paste CREATE TABLE statements or describe the tables]
What I think it does: [your best guess, or "no idea"]

Please:
1. Describe in two sentences what the query returns: one row per what, and which columns.
2. Walk through it in the order the database actually evaluates it (FROM and JOIN, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT), not the order it's written.
3. For each join, say whether it can multiply rows and whether it can drop rows.
4. Flag anything suspicious: a LEFT JOIN undone by a WHERE filter, SELECT DISTINCT hiding duplicates, implicit type casts, or NOT IN with nullable columns.
5. Suggest one small test query I can run to check each suspicion.

Output: the summary, a numbered walkthrough, a list of suspicious spots with a test query for each.`,
  },
  {
    id: "data-window-functions",
    title: "Solve a problem with window functions",
    category: "Writing queries",
    level: "Intermediate",
    summary:
      "Uses window functions for running totals, rankings and previous-row comparisons instead of self-joins and subqueries.",
    tags: ["window functions", "sql", "analytics"],
    prompt: `Help me write a query using window functions.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Schema: [paste CREATE TABLE statements for the tables involved]
What I need: [e.g. "each customer's running revenue total by month", "top 3 products per category", "days since the user's previous order"]
Current query, if I have one: [paste it, even if it's slow or uses self-joins]

Please:
1. Choose the right function (ROW_NUMBER, RANK, DENSE_RANK, LAG, LEAD, SUM OVER, AVG OVER, FIRST_VALUE, NTILE) and explain why it fits better than the alternatives.
2. Write the query with the PARTITION BY, ORDER BY and frame clause spelled out. Explain what the frame (ROWS vs RANGE, UNBOUNDED PRECEDING, CURRENT ROW) does here.
3. Show how ties are handled and whether that matches what I asked for.
4. If filtering on the window result is needed, wrap it in a CTE, since window results can't go in WHERE directly.
5. Note any feature my engine or version doesn't support and give a workaround.

Output: the SQL in a code block, a 5-row sample of what the result looks like, and a short explanation of the window clause.`,
  },
  {
    id: "data-refactor-query-into-ctes",
    title: "Refactor a tangled query into readable CTEs",
    category: "Writing queries",
    level: "Intermediate",
    summary:
      "Rewrites a long nested query into named steps that are easier to read and test, and proves the output is unchanged.",
    tags: ["ctes", "refactoring", "sql"],
    prompt: `Refactor this long query into readable steps without changing what it returns.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Query: [paste the query]
Schema: [paste CREATE TABLE statements for the tables involved]
Who maintains it: [e.g. "analysts who know basic SQL"]

Please:
1. Identify the logical steps hidden in the nesting (base filter, enrichment, aggregation, ranking, final shape).
2. Rewrite it as a chain of CTEs with descriptive names, one step per CTE, and a short comment above each.
3. Remove repeated subqueries and keep each calculation in exactly one place.
4. Check for behaviour changes: row counts, null handling, duplicate rows and sort order. Call out anything that might differ.
5. Mention whether CTEs could change performance on my engine (for example, materialisation rules in older PostgreSQL versions) and how to check.
6. Give me a comparison query using EXCEPT (or an equivalent for my engine) to prove the old and new versions return the same rows.

Output: the refactored SQL, a list of possible behaviour differences, and the comparison query.`,
  },

  // ---------------------------------------------------------------------------
  // Slow queries & indexes
  // ---------------------------------------------------------------------------
  {
    id: "data-slow-query-first-checks",
    title: "Run first checks on a slow query",
    category: "Slow queries & indexes",
    level: "Beginner",
    summary:
      "Walks you through the basic checks for a slow query before you reach for complex tuning.",
    tags: ["performance", "slow queries", "basics"],
    prompt: `A query is slow and I'm not sure where to start. Walk me through the first checks.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Query: [paste the query]
Schema and existing indexes: [paste CREATE TABLE and CREATE INDEX statements]
Rough table sizes: [e.g. "orders: 4 million rows, customers: 200k"]
How slow, and how often it runs: [e.g. "6 seconds, on every dashboard load"]

Please:
1. Tell me the exact command to get the query plan on my engine, and what to look for in the output at a beginner level.
2. Check the query for common causes: functions on indexed columns in WHERE, leading wildcards in LIKE, SELECT * on wide tables, missing LIMIT, OR conditions across columns, and type mismatches in joins.
3. Check whether the columns in WHERE, JOIN and ORDER BY are covered by an index.
4. Suggest up to 3 fixes, starting with the simplest, and estimate how much each might help (big, some, small).
5. Remind me to test any new index on a copy or staging database first, and how to measure before and after.

Output: the plan command, a checklist of findings, and the ranked list of fixes with estimated impact.`,
  },
  {
    id: "data-interpret-explain-analyze",
    title: "Interpret an EXPLAIN ANALYZE plan",
    category: "Slow queries & indexes",
    level: "Intermediate",
    summary:
      "Reads a pasted query plan with you, finds where the time actually goes and tells you what to change.",
    tags: ["explain analyze", "query plans", "performance"],
    prompt: `Interpret this query plan and tell me why the query is slow.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Query: [paste the query]
Plan: [paste the full output of EXPLAIN (ANALYZE, BUFFERS) for PostgreSQL, EXPLAIN ANALYZE for MySQL 8, or EXPLAIN QUERY PLAN for SQLite]
Schema and indexes: [paste CREATE TABLE and CREATE INDEX statements]

Please:
1. Find the nodes where most of the time is spent. Use the actual time and loop counts, not just the cost estimates.
2. Compare estimated rows with actual rows for each important node. Flag any estimate that is off by 10x or more and explain what that usually means (stale statistics, correlated columns, skewed data).
3. Explain each expensive node in plain English: sequential scan, nested loop, hash join, sort spilling to disk, bitmap heap scan.
4. Recommend specific changes: an index (give the exact CREATE INDEX), a query rewrite, running ANALYZE, or a config setting. Tie each one to the node it fixes.
5. Estimate the impact of each change (e.g. "should drop this node from 3.2s to under 50ms") and say what could make the estimate wrong.
6. Tell me how to re-run the plan to confirm the fix.

Output: a table with columns Node | Time | Est. rows | Actual rows | Problem, then the recommended changes with SQL and estimated impact.`,
  },
  {
    id: "data-composite-index-design",
    title: "Choose the right composite index",
    category: "Slow queries & indexes",
    level: "Intermediate",
    summary:
      "Picks column order for a multi-column index based on your real query patterns, with the trade-offs and estimated impact.",
    tags: ["indexes", "composite index", "performance"],
    prompt: `Help me design composite indexes for a table based on how it's actually queried.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Table schema and current indexes: [paste CREATE TABLE and CREATE INDEX statements]
Row count and growth: [e.g. "12 million rows, adding 50k per day"]
The queries that hit this table most: [paste 3-5 queries, with how often each runs]
Write load: [e.g. "about 200 inserts per second at peak"]

Please:
1. For each query, list the columns used for equality filters, range filters, sorting and the columns it selects.
2. Propose composite indexes with column order justified: equality columns first, then range or sort columns. Explain the leftmost prefix rule with my columns.
3. Say whether a covering index (INCLUDE in PostgreSQL, extra trailing columns in MySQL) or a partial index would help.
4. Check for overlap: can one index serve several queries? Are any existing indexes now redundant?
5. Estimate impact for each new index: which queries speed up and roughly how much, the extra disk size, and the added cost on writes.
6. Give the exact CREATE INDEX statements, using CREATE INDEX CONCURRENTLY on PostgreSQL or an online DDL option on MySQL so the table isn't locked. Remind me to try them on a copy first.

Output: a table with columns Index | Serves queries | Est. speedup | Est. size | Write cost, then the SQL to create new indexes and drop redundant ones.`,
  },
  {
    id: "data-index-audit",
    title: "Audit all indexes for waste and gaps",
    category: "Slow queries & indexes",
    level: "Advanced",
    summary:
      "Finds unused, duplicate and missing indexes across a database using its own statistics, with a safe plan to change them.",
    tags: ["indexes", "audit", "database health"],
    prompt: `Audit the indexes in my database and give me a safe plan to clean them up.

Database: [PostgreSQL 16 / MySQL 8]
Schema and indexes: [paste the schema dump, or the CREATE INDEX statements for the main tables]
Usage stats: [paste output from pg_stat_user_indexes and pg_stat_statements for PostgreSQL, or sys.schema_unused_indexes and performance_schema digests for MySQL]
How long since stats were reset: [e.g. "30 days, covers month-end reporting"]

Please:
1. Give me the exact queries to collect the stats above if I haven't pasted them yet.
2. List unused indexes (zero or near-zero scans) and check each one isn't backing a primary key, unique constraint or foreign key before suggesting removal.
3. List duplicate or overlapping indexes, where one is a leftmost prefix of another.
4. Find missing indexes from the top slow or frequent statements, and from foreign key columns with no index.
5. Estimate the impact of each change: disk saved, write cost reduced, or queries sped up.
6. Write a rollout plan: drop indexes one at a time, keep the CREATE statement to restore each one, use DROP INDEX CONCURRENTLY where possible, and watch query latency for a full business cycle before the next step.

Output: three tables (Unused, Duplicate, Missing) with columns Index | Table | Evidence | Est. impact | Action, then the rollout plan with restore statements.`,
  },

  // ---------------------------------------------------------------------------
  // Schema design
  // ---------------------------------------------------------------------------
  {
    id: "data-schema-from-feature",
    title: "Design a first schema from a feature description",
    category: "Schema design",
    level: "Beginner",
    summary:
      "Turns a plain description of a feature into tables, columns, keys and relationships you can create right away.",
    tags: ["schema design", "tables", "basics"],
    prompt: `Design a database schema for a feature I'm building.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Feature description: [e.g. "users can create projects, invite teammates with a role, and leave comments on tasks"]
Existing tables it must connect to: [paste CREATE TABLE statements, or "none yet"]
Expected size: [e.g. "a few thousand users, maybe 1 million comments in a year"]

Please:
1. List the entities (things) and the relationships between them (one-to-many, many-to-many) in plain English first.
2. Write CREATE TABLE statements with primary keys, foreign keys, NOT NULL where the value is always required, sensible column types, and created_at and updated_at columns.
3. Use a join table for each many-to-many relationship and explain why.
4. Decide what happens on delete for each foreign key (CASCADE, RESTRICT, SET NULL) and justify each choice.
5. Add the indexes the obvious queries will need, such as foreign key columns.
6. List 3 example queries the app will run and show they work with this schema.

Output: the entity list, the SQL in a code block, a short note on each delete rule, and the example queries.`,
  },
  {
    id: "data-normalise-vs-denormalise",
    title: "Decide where to normalise and where to denormalise",
    category: "Schema design",
    level: "Intermediate",
    summary:
      "Weighs data integrity against read speed for your specific tables and tells you which duplication is worth it.",
    tags: ["normalisation", "denormalisation", "trade-offs"],
    prompt: `Help me decide whether to normalise or denormalise parts of my schema.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Schema: [paste CREATE TABLE statements]
Read patterns: [the main queries and how often they run]
Write patterns: [what gets updated, how often, by whom]
The pain I'm feeling: [e.g. "the product page needs 6 joins", "customer address is stored in three places and drifts"]

Please:
1. Point out where the schema is under-normalised (the same fact stored in several places) and what bugs that can cause.
2. Point out where it is over-normalised for its read pattern (many joins for one common screen).
3. For each candidate change, compare the options: keep normalised and add an index, add a denormalised column kept up to date by the app or a trigger, use a materialised view, or use a cached summary table.
4. For any denormalisation, explain exactly how the copy stays correct, what happens if the sync fails, and how to detect drift with a query.
5. Recommend one option per case and explain the trade-off in one or two sentences.

Output: a table with columns Area | Problem | Options | Recommendation | How it stays correct, then the SQL for the recommended changes.`,
  },
  {
    id: "data-constraints-and-keys",
    title: "Tighten a schema with constraints",
    category: "Schema design",
    level: "Intermediate",
    summary:
      "Adds the keys, unique rules and check constraints that stop bad data at the database level, with a safe way to apply them.",
    tags: ["constraints", "data integrity", "schema design"],
    prompt: `Review my schema and add constraints so bad data can't get in.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Schema: [paste CREATE TABLE statements]
Business rules: [e.g. "an email is unique per account", "price is never negative", "end_date is after start_date"]
Known bad data already present: [describe, or "not sure"]

Please:
1. Map each business rule to a database constraint: PRIMARY KEY, FOREIGN KEY, UNIQUE (including composite or partial unique), NOT NULL, CHECK, or an exclusion constraint where my engine supports it.
2. Find rules that are only enforced in app code today and say which ones should move into the database.
3. Before adding each constraint, give me a query that finds existing rows that would violate it.
4. Write the ALTER TABLE statements. On PostgreSQL, use NOT VALID then VALIDATE CONSTRAINT for large tables to avoid long locks. Note what my engine can and can't do (SQLite has limited ALTER TABLE support).
5. Tell me to run everything on a copy of the database first and to wrap each change in a transaction where the engine allows it.

Output: a table with columns Rule | Constraint | Violation check query, then the ALTER TABLE statements in a safe order.`,
  },
  {
    id: "data-multi-tenant-schema",
    title: "Design a multi-tenant schema",
    category: "Schema design",
    level: "Advanced",
    summary:
      "Compares shared tables, schema-per-tenant and database-per-tenant for your SaaS, and designs isolation that holds up.",
    tags: ["multi-tenant", "saas", "row level security"],
    prompt: `Help me design the data model for a multi-tenant SaaS app.

Database: [PostgreSQL 16 / MySQL 8]
Current schema: [paste CREATE TABLE statements, or describe the main entities]
Tenants: [e.g. "about 500 companies now, a few very large ones"]
Requirements: [e.g. "strict data isolation, some customers want data residency in the EU, per-tenant exports"]
Stack: [e.g. "Node with Prisma", "Laravel"]

Please:
1. Compare shared tables with a tenant_id column, schema per tenant, and database per tenant on isolation, cost, migrations, noisy neighbours and reporting across tenants.
2. Recommend one model for my case and say what would make me switch later.
3. For the recommended model, show the schema changes: where tenant_id goes, composite primary or unique keys that include tenant_id, and indexes that lead with tenant_id.
4. Design the isolation layer. On PostgreSQL, write row level security policies and show how the app sets the current tenant per request. Explain how to stop a missing filter from leaking data.
5. Cover operations: running migrations across tenants, exporting or deleting one tenant's data, and moving a large tenant to its own database.
6. List tests that prove one tenant can never read another tenant's rows.

Output: the comparison table, the recommendation, the SQL for schema and policies, and the isolation test list.`,
  },

  // ---------------------------------------------------------------------------
  // Migrations
  // ---------------------------------------------------------------------------
  {
    id: "data-write-safe-migration",
    title: "Write a migration with a tested rollback",
    category: "Migrations",
    level: "Intermediate",
    summary:
      "Produces an up and down migration for a schema change, plus the checks to run before and after deploying it.",
    tags: ["migrations", "rollback", "schema changes"],
    prompt: `Write a database migration for this change, with a rollback I can trust.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Migration tool: [e.g. Prisma Migrate, Laravel migrations, Drizzle Kit, Flyway, plain SQL]
Current schema: [paste CREATE TABLE statements for the affected tables]
Change I want: [e.g. "add a nullable phone column to users and an index on it", "split full_name into first_name and last_name"]
Table sizes: [rough row counts]

Please:
1. Write the up migration in my tool's format.
2. Write the down migration. If the change can't be fully undone (dropping a column loses data), say so clearly and explain how to restore from backup instead.
3. Wrap the migration in a transaction if my engine supports transactional DDL. If it doesn't (MySQL), explain what happens if it fails halfway.
4. Flag any step that locks the table or rewrites it, and estimate how long that might take at my table size.
5. List pre-deploy checks (backup taken, migration tested on a copy of production data) and post-deploy checks (queries to confirm the new shape and row counts).
6. Never drop or overwrite data without a confirmed backup. Add that as a checklist item.

Output: the up migration, the down migration, a lock and risk note, and the before and after checklists.`,
  },
  {
    id: "data-expand-contract-migration",
    title: "Plan a zero-downtime change with expand and contract",
    category: "Migrations",
    level: "Advanced",
    summary:
      "Splits a breaking schema change into safe deploy steps so old and new code both work while it rolls out.",
    tags: ["zero downtime", "expand contract", "migrations"],
    prompt: `Plan a zero-downtime schema change using the expand and contract pattern.

Database: [PostgreSQL 16 / MySQL 8]
Current schema: [paste CREATE TABLE statements for the affected tables]
Change: [e.g. "rename users.name to users.full_name", "move address fields into a separate addresses table", "change amount from float to integer cents"]
Deploy setup: [e.g. "rolling deploys, 3 app servers, old and new code run side by side for about 10 minutes"]
Table size and write rate: [rough numbers]

Please:
1. Break the change into phases: expand (add new structure alongside the old), migrate (dual write and backfill), switch reads, and contract (remove the old structure).
2. For each phase give: the SQL, the app code change, what old and new code versions each read and write, and how to confirm the phase is done before moving on.
3. Choose how dual writing works (in app code or a trigger) and explain the trade-off.
4. Make the backfill batched and resumable, and say how to check old and new columns match with a query.
5. Give rollback steps for every phase. Point out the point of no return (usually the contract step) and require a fresh backup before it.
6. Avoid long locks: use CREATE INDEX CONCURRENTLY, NOT VALID constraints, and online DDL where my engine supports them.

Output: a table with columns Phase | SQL | App change | Rollback | Done when, followed by the full SQL for each phase.`,
  },
  {
    id: "data-batched-backfill",
    title: "Write a safe batched backfill",
    category: "Migrations",
    level: "Advanced",
    summary:
      "Fills or fixes a column across millions of rows in small, resumable batches without locking the table or overloading replicas.",
    tags: ["backfill", "batching", "large tables"],
    prompt: `Write a backfill that updates a large table safely in batches.

Database: [PostgreSQL 16 / MySQL 8]
Schema: [paste CREATE TABLE for the table and any tables it reads from]
What the backfill does: [e.g. "set orders.total_cents from orders.total * 100", "fill accounts.region from a lookup table"]
Table size: [e.g. "40 million rows"]
Constraints: [e.g. "has read replicas with lag alerts at 30s", "busy between 9am and 6pm"]
Where it runs: [a SQL script, a job in my app, a one-off script in Python or Node]

Please:
1. Batch by primary key range (keyset), not OFFSET, and explain why.
2. Pick a starting batch size, explain how to tune it, and add a short pause between batches. Watch replica lag and slow down if it rises.
3. Make it idempotent and resumable: only touch rows that still need the change, and record progress so a restart picks up where it stopped.
4. Commit each batch in its own transaction so locks are short.
5. Add a dry-run mode that counts affected rows without writing, and a verification query to run at the end.
6. Before starting: test on a copy of production data and take a backup or snapshot. If values are being overwritten, keep the old values in a backup column or table until verified.
7. Give a rollback plan.

Output: the backfill script, a run checklist (before, during, after), the verification query and the rollback steps.`,
  },
  {
    id: "data-review-migration-risk",
    title: "Review a migration for risk before running it",
    category: "Migrations",
    level: "Intermediate",
    summary:
      "Checks a migration someone wrote for locks, data loss and slow steps, and tells you whether it's safe to ship as is.",
    tags: ["migrations", "code review", "risk"],
    prompt: `Review this migration before I run it against production.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Migration: [paste the migration file or SQL]
Current schema: [paste CREATE TABLE statements for the affected tables]
Table sizes and traffic: [rough row counts and peak queries per second]
Deploy process: [e.g. "migrations run automatically before the new app version starts"]

Please:
1. Go through each statement and say what lock it takes, whether it rewrites the table, and roughly how long it could take at my table size.
2. Flag anything that can lose data: dropped columns or tables, type changes that truncate, NOT NULL added without a default, or cascading deletes.
3. Flag compatibility issues: will the currently running app version break while this runs or right after?
4. Check the rollback: is there a down migration, and does it actually restore the previous state?
5. Give a verdict: safe to run, safe with changes, or needs a different approach. For anything unsafe, rewrite the statement safely.
6. Add the safety checklist: backup confirmed, tested on a copy, run in a transaction where possible, and a lock_timeout or equivalent so it fails fast instead of queueing behind traffic.

Output: a table with columns Statement | Lock | Rewrite | Data loss risk | Fix, then the verdict and the corrected migration.`,
  },

  // ---------------------------------------------------------------------------
  // Analytics & reporting
  // ---------------------------------------------------------------------------
  {
    id: "data-metrics-by-period",
    title: "Write a daily or weekly metrics query",
    category: "Analytics & reporting",
    level: "Beginner",
    summary:
      "Builds a time-series query for counts or totals per day, week or month, with empty periods filled in so charts don't lie.",
    tags: ["metrics", "time series", "reporting"],
    prompt: `Write a query that reports a metric per time period, ready for a chart.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Schema: [paste CREATE TABLE statements for the tables involved]
Metric: [e.g. "new signups", "revenue from paid orders", "active users"]
Period and range: [e.g. "per week for the last 12 weeks"]
Time zone for reporting: [e.g. "Asia/Manila", "UTC"]

Please:
1. Define the metric precisely (which rows count, which timestamp column to use) and list your assumptions.
2. Group by the period using my engine's date functions, converting to my reporting time zone first.
3. Fill in periods with no data so they show as 0 instead of disappearing (generate_series in PostgreSQL, a recursive CTE in MySQL or SQLite).
4. Add a column comparing each period with the previous one (change and percent change).
5. Explain how to handle the current, incomplete period so it doesn't look like a drop.

Output: the SQL in a code block, a sample of the result shape, and a short explanation of the date and time zone handling.`,
  },
  {
    id: "data-funnel-conversion",
    title: "Build a conversion funnel query",
    category: "Analytics & reporting",
    level: "Intermediate",
    summary:
      "Counts how many users reach each step of a funnel in order, with conversion rates between steps.",
    tags: ["funnel", "conversion", "analytics"],
    prompt: `Write a SQL funnel that shows how many users make it through each step.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Schema: [paste CREATE TABLE for the events table and any user tables]
Funnel steps, in order: [e.g. "viewed_pricing, started_signup, completed_signup, created_project"]
Rules: [e.g. "steps must happen in order", "all within 7 days of the first step", "count each user once"]
Date range: [e.g. "users whose first step was in October 2026"]

Please:
1. Write the query so each user is counted once per step, and only if they completed the earlier steps first, within the time window.
2. Return one row per step with: users reaching the step, conversion from the previous step, and conversion from the first step.
3. Add an optional breakdown by a segment column (e.g. traffic source or plan) without rewriting the whole query.
4. Explain how duplicate events, events out of order and users with missing IDs are handled.
5. Suggest an index that would help this query on a large events table and estimate its impact.

Output: the SQL, a sample result table, and notes on the edge cases.`,
  },
  {
    id: "data-cohort-retention",
    title: "Write a cohort retention query",
    category: "Analytics & reporting",
    level: "Intermediate",
    summary:
      "Groups users by signup week or month and shows what share come back in each later period, as a retention matrix.",
    tags: ["cohorts", "retention", "sql"],
    prompt: `Write a cohort retention query for my product.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Schema: [paste CREATE TABLE for users and the activity or events table]
Cohort definition: [e.g. "month of signup"]
What counts as retained: [e.g. "at least one order in the period", "logged in at least once"]
Period size and range: [e.g. "monthly cohorts, months 0 to 11"]

Please:
1. Build a CTE for each user's cohort, then a CTE for each user's active periods, then join them to get the period number (0, 1, 2 and so on).
2. Return a long format result: cohort, period_number, cohort_size, retained_users, retention_rate.
3. Show how to pivot it into a matrix (cohorts as rows, periods as columns) in SQL if my engine allows, or in a spreadsheet.
4. Make sure cohorts that are too young for a period show as empty, not as 0 percent.
5. Explain the difference between classic retention (active in that exact period) and rolling retention (active in that period or any later one), and show the change needed for each.

Output: the SQL, a sample of the long result, the pivot approach, and a short note on reading the matrix.`,
  },
  {
    id: "data-reconcile-conflicting-reports",
    title: "Reconcile two reports that disagree",
    category: "Analytics & reporting",
    level: "Advanced",
    summary:
      "Tracks down why two dashboards or queries give different numbers for the same metric, row by row.",
    tags: ["reconciliation", "metrics", "data quality"],
    prompt: `Two reports show different numbers for what should be the same metric. Help me find out why.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Report A: [paste its query, or describe the tool and its settings]
Report B: [paste its query, or describe the tool and its settings]
The numbers: [e.g. "A says 1,240 paid orders in October, B says 1,198"]
Schema: [paste CREATE TABLE statements for the tables involved]

Please:
1. List every definition difference between the two: filters, time zone, which timestamp, status values, treatment of refunds, test accounts, deleted rows and currency.
2. List every mechanical difference: join fan-out, inner versus left joins, DISTINCT, rounding, and data freshness (live table versus a nightly copy).
3. Write queries that return the row-level IDs counted by A but not B, and by B but not A.
4. Give a method to explain the gap step by step, from A's number to B's number, one difference at a time.
5. Recommend a single agreed definition, written as a short metric spec and a reference query both reports should use.

Output: the difference checklist, the diff queries, a step-by-step bridge from A to B, and the metric spec with its reference query.`,
  },

  // ---------------------------------------------------------------------------
  // Data cleaning
  // ---------------------------------------------------------------------------
  {
    id: "data-profile-table-quality",
    title: "Profile a table for data quality problems",
    category: "Data cleaning",
    level: "Beginner",
    summary:
      "Gives you queries that show nulls, duplicates, odd values and outliers in a table before you trust it.",
    tags: ["data quality", "profiling", "basics"],
    prompt: `Help me check the quality of a table before I use it for anything important.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Schema: [paste CREATE TABLE for the table]
What the data is used for: [e.g. "monthly revenue report", "email campaign list"]
Row count: [rough number]

Please:
1. Write a profiling query per column: count of nulls, count of distinct values, min and max, and the most common values.
2. Write checks for likely problems: duplicate rows on what should be a unique key, empty strings versus nulls, leading or trailing spaces, dates in the future or far past, negative amounts, and invalid emails.
3. Explain what each result means and which problems matter for my use case.
4. Rank the problems found by how much they would distort the result.
5. Keep everything read-only. Don't change any data in this step.

Output: the profiling queries in a code block, then a checklist of problems with a short note on why each matters.`,
  },
  {
    id: "data-standardise-text-fields",
    title: "Standardise messy text fields",
    category: "Data cleaning",
    level: "Beginner",
    summary:
      "Cleans up inconsistent names, phone numbers, countries and casing with SQL you can preview before applying.",
    tags: ["data cleaning", "text", "standardisation"],
    prompt: `Help me clean up inconsistent text values in a table.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Schema: [paste CREATE TABLE for the table]
Columns to clean: [e.g. "country (has 'PH', 'Phil.', 'philippines'), phone (mixed formats), company_name (random casing)"]
Sample of the messy values: [paste 20-30 real examples]
Target format: [e.g. "ISO country codes, E.164 phone numbers, trimmed company names"]

Please:
1. For each column, group the distinct messy values and propose a mapping to the clean value.
2. Write a SELECT that shows old value and new value side by side, so I can review before changing anything.
3. Write the UPDATE statements, wrapped in a transaction, with a count check before COMMIT.
4. For values that can't be mapped with confidence, leave them unchanged and list them for manual review.
5. Recommend a constraint or lookup table so the mess doesn't come back.
6. Remind me to back up the table or run this on a copy first.

Output: the mapping table, the preview query, the transaction-wrapped updates, and the list of values needing manual review.`,
  },
  {
    id: "data-dedupe-records",
    title: "Find and merge duplicate records",
    category: "Data cleaning",
    level: "Intermediate",
    summary:
      "Detects duplicates in messy customer or contact data, picks a surviving record, and merges related rows safely.",
    tags: ["deduplication", "data cleaning", "merging"],
    prompt: `Help me deduplicate messy records in a table and merge them safely.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Schema: [paste CREATE TABLE for the table and any tables that reference it]
What a duplicate looks like: [e.g. "same person with different email casing, extra spaces, or missing phone"]
Sample rows: [paste 10-20 example rows, with personal data replaced by fake values]

Please:
1. Propose matching rules from strict to loose: exact match on a normalised email, then normalised phone, then name plus postcode. On PostgreSQL, suggest pg_trgm similarity for fuzzy name matching.
2. Write a query that groups likely duplicates and gives each group an ID, with a confidence label per rule.
3. Define the survivor rule (e.g. oldest record, or the one with the most complete fields) and how to fill gaps from the other records.
4. Write the merge: repoint foreign keys from the duplicates to the survivor, then remove or soft-delete the duplicates, all inside a transaction.
5. Keep a mapping table of old ID to survivor ID so the merge can be audited and undone.
6. Only auto-merge high-confidence groups. List the rest for manual review. Test on a copy and take a backup before running the merge.

Output: the matching rules, the grouping query, the merge script in a transaction, the mapping table design, and the undo steps.`,
  },
  {
    id: "data-repair-orphaned-records",
    title: "Repair orphaned and inconsistent records",
    category: "Data cleaning",
    level: "Advanced",
    summary:
      "Finds rows that break relationships across tables, quarantines them and fixes the data so you can add foreign keys.",
    tags: ["referential integrity", "data repair", "foreign keys"],
    prompt: `My database has rows that point to records that don't exist, and totals that don't add up. Help me repair it.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Schema: [paste CREATE TABLE statements for the related tables]
Symptoms: [e.g. "order_items with no matching order", "invoices.total doesn't match the sum of lines"]
Why it happened, if known: [e.g. "no foreign keys, deletes done in app code"]

Please:
1. Write detection queries for each kind of problem: orphaned child rows, missing parents, mismatched totals, and duplicate keys.
2. Count each problem and show a sample of affected rows.
3. For each problem, propose a fix: restore the parent, reassign, recalculate, or move the rows to a quarantine table. Never delete outright.
4. Write the quarantine table design and the scripts that copy bad rows there before changing anything.
5. Wrap each fix in a transaction with before and after counts, and run it on a copy first.
6. Once clean, add the foreign keys and check constraints that stop it happening again, using NOT VALID then VALIDATE on PostgreSQL for large tables.
7. Explain the root cause in the app that needs fixing too.

Output: a table with columns Problem | Rows affected | Fix | Prevention, then the detection queries, the quarantine and fix scripts, and the constraint SQL.`,
  },

  // ---------------------------------------------------------------------------
  // Spreadsheets & CSV
  // ---------------------------------------------------------------------------
  {
    id: "data-spreadsheet-formula",
    title: "Write a spreadsheet formula for a lookup or summary",
    category: "Spreadsheets & CSV",
    level: "Beginner",
    summary:
      "Gets you the right Google Sheets or Excel formula for lookups, conditional totals and cleanup, with an explanation.",
    tags: ["spreadsheets", "formulas", "excel"],
    prompt: `Write a spreadsheet formula for what I need.

Tool: [Google Sheets / Excel 365 / older Excel]
Sheet layout: [e.g. "Sheet 'Orders': A=date, B=customer, C=amount, D=status. Sheet 'Customers': A=customer, B=region"]
What I need: [e.g. "total paid amount per region for this month", "pull each customer's region into the Orders sheet"]
Sample data: [paste a few rows, with fake values if needed]

Please:
1. Pick the right functions for my tool (XLOOKUP, INDEX and MATCH, SUMIFS, COUNTIFS, FILTER, QUERY, UNIQUE, ARRAYFORMULA) and explain why.
2. Write the formula with exact cell ranges based on my layout, and say which cell to put it in.
3. Explain each part of the formula in plain English.
4. Handle common problems: blank rows, text that looks like a number, extra spaces, and lookups with no match (show a clear fallback instead of an error).
5. If a pivot table would be simpler than a formula, say so and give the steps.

Output: the formula, where to put it, a part-by-part explanation and a note on edge cases.`,
  },
  {
    id: "data-csv-to-table",
    title: "Turn a CSV into a table and import it",
    category: "Spreadsheets & CSV",
    level: "Beginner",
    summary:
      "Creates a table that fits your CSV and gives you the exact command to load it, with the common import errors covered.",
    tags: ["csv", "import", "basics"],
    prompt: `Help me load a CSV file into a database table.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
CSV header and first 10 rows: [paste them]
Approx row count and file size: [e.g. "80k rows, 12 MB"]
Encoding and delimiter, if known: [e.g. "UTF-8, comma", "exported from Excel"]
Where I'm running it: [psql, MySQL client, sqlite3, a GUI like DBeaver or TablePlus]

Please:
1. Propose a CREATE TABLE with a sensible type for each column, based on the sample. Explain choices like numeric for money and date versus text for dates.
2. Give the exact import command for my engine and tool (COPY or \\copy for PostgreSQL, LOAD DATA LOCAL INFILE for MySQL, .import for SQLite), with header, delimiter, quote and null settings.
3. Suggest loading into a staging table with all text columns first if the data looks messy, then inserting into the real table with casts.
4. List the errors I'm likely to hit (encoding, date formats, thousands separators, empty strings) and how to fix each.
5. Give a quick check query to confirm the row count and spot-check values after import.

Output: the CREATE TABLE statement, the import command, the error checklist and the verification query.`,
  },
  {
    id: "data-csv-import-validation",
    title: "Validate a CSV import with a row-level error report",
    category: "Spreadsheets & CSV",
    level: "Intermediate",
    summary:
      "Designs validation for user-uploaded CSVs so good rows import, bad rows are reported clearly and nothing half-loads.",
    tags: ["csv", "validation", "imports"],
    prompt: `Design the validation for a CSV import feature in my app.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Target schema: [paste CREATE TABLE for the destination table]
Expected CSV columns and rules: [e.g. "email required and valid, amount positive with 2 decimals, date in YYYY-MM-DD, sku must exist in products"]
Stack: [e.g. "Node with Zod", "Laravel", "Python with pandas"]
Who uploads: [e.g. "customers, non-technical, files up to 50k rows"]

Please:
1. Define the validation in layers: file level (size, encoding, header names), row level (types, required fields, formats) and cross-row or database level (duplicates within the file, foreign keys, existing records).
2. Write the validation schema or code for my stack.
3. Design the error report: row number, column, value, and a plain-language message the uploader can act on. Return it as a downloadable CSV.
4. Choose the import mode and explain it: all-or-nothing in one transaction, or import valid rows and report the rest. Recommend one for my case.
5. Load through a staging table, then insert into the real table in a transaction, so a failure never leaves a partial import.
6. Write test cases: a clean file, a wrong header, mixed date formats, duplicate rows, a huge file, and a file with a BOM.

Output: the validation rules table (Column | Rule | Error message), the code, the import flow and the test cases.`,
  },
  {
    id: "data-spreadsheet-to-database",
    title: "Move a spreadsheet workflow into a database",
    category: "Spreadsheets & CSV",
    level: "Intermediate",
    summary:
      "Turns a shared spreadsheet that has outgrown itself into a proper schema, with a migration plan for the existing data.",
    tags: ["spreadsheets", "schema design", "migration"],
    prompt: `Our team runs a process on a shared spreadsheet and it's breaking. Help me move it into a database.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Spreadsheet structure: [list the tabs and columns, and paste a few sample rows with fake data]
How people use it: [e.g. "sales adds leads, ops updates status, finance pulls a monthly total"]
Problems today: [e.g. "duplicate rows, overwritten edits, inconsistent status values, formulas breaking"]

Please:
1. Identify the real entities hidden in the sheet (often one tab mixes several) and design normalised tables with keys and constraints.
2. Map every spreadsheet column to its new home, including columns that become lookup tables (status, owner, category).
3. Replace spreadsheet formulas with queries or views, and show the SQL for the main ones.
4. Write a migration script: export to CSV, load to a staging table, clean and dedupe, then insert into the new tables. Keep the original sheet read-only as a backup until the move is verified.
5. Suggest how people will edit the data now (a simple admin tool, a form, or a sheet that syncs one way) so they don't fall back to the spreadsheet.
6. List checks that prove the migrated totals match the sheet.

Output: the column mapping table (Sheet column | New table.column | Notes), the CREATE TABLE statements, the migration steps and the verification queries.`,
  },

  // ---------------------------------------------------------------------------
  // ORMs & APIs
  // ---------------------------------------------------------------------------
  {
    id: "data-translate-sql-and-orm",
    title: "Translate between raw SQL and ORM code",
    category: "ORMs & APIs",
    level: "Beginner",
    summary:
      "Converts a SQL query into your ORM's syntax, or shows the SQL your ORM code actually runs, so you know what hits the database.",
    tags: ["orm", "sql", "prisma"],
    prompt: `Translate between SQL and my ORM so I understand what actually runs.

ORM: [Prisma / Drizzle / Eloquent / Sequelize / TypeORM / SQLAlchemy / Django ORM]
Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Schema or models: [paste the Prisma schema, model classes or CREATE TABLE statements]
Direction: [SQL to ORM, or ORM to SQL]
Code to translate: [paste the SQL query or the ORM code]

Please:
1. Write the equivalent code in the other form.
2. Explain which ORM methods map to which SQL clauses (where, include or with, select, orderBy, groupBy).
3. Point out anything that doesn't translate cleanly and offer the ORM's raw query option for that part, using parameter binding, never string concatenation.
4. Tell me how to log the actual SQL the ORM generates so I can check it myself.
5. Note if the ORM version will run more than one query for this (for example, eager loading relations as separate queries).

Output: the translated code, a short mapping table (ORM call | SQL clause), and how to turn on query logging.`,
  },
  {
    id: "data-n-plus-one-detection",
    title: "Find and fix N+1 queries in ORM code",
    category: "ORMs & APIs",
    level: "Intermediate",
    summary:
      "Spots the loops that fire one query per row in Prisma, Eloquent or Drizzle and rewrites them to load data in one or two queries.",
    tags: ["n+1", "orm", "performance"],
    prompt: `Find N+1 query problems in my ORM code and fix them.

ORM: [Prisma / Drizzle / Eloquent / another]
Database: [PostgreSQL 16 / MySQL 8 / SQLite]
Models or schema: [paste the relevant models or schema file]
Code: [paste the endpoint, resolver, controller or component that loads the data]
Symptom: [e.g. "the orders page makes 300 queries", "the GraphQL list resolver is slow"]

Please:
1. Point out each place where a query runs inside a loop, a map, a template or a per-row resolver, and count how many queries it causes for N rows.
2. Show how to confirm it: turn on query logging (Prisma log option, Laravel DB::listen or Debugbar, Drizzle logger) or use a tool like Laravel's preventLazyLoading.
3. Rewrite each case with eager loading (include in Prisma, with() in Eloquent, the relational query API or a join in Drizzle), a single batched query with IN, or a DataLoader for GraphQL.
4. Watch for the opposite problem: loading huge relations you don't need. Select only the needed fields.
5. Estimate the impact: queries before and after, and the expected change in response time.
6. Suggest a test or check that fails if the N+1 comes back, such as asserting a maximum query count.

Output: a table with columns Location | Cause | Queries before | Queries after, then the fixed code and the regression test.`,
  },
  {
    id: "data-api-cursor-pagination",
    title: "Design cursor pagination and filtering for an API",
    category: "ORMs & APIs",
    level: "Advanced",
    summary:
      "Builds a list endpoint with stable cursor pagination, filters and sorting, backed by the indexes that keep it fast at scale.",
    tags: ["pagination", "api design", "indexes"],
    prompt: `Design the pagination, filtering and sorting for a list endpoint that has to stay fast on a large table.

Database: [PostgreSQL 16 / MySQL 8]
ORM or query layer: [Prisma / Drizzle / Eloquent / raw SQL]
Schema and indexes: [paste CREATE TABLE and CREATE INDEX statements]
Endpoint: [e.g. "GET /orders, filter by status and date range, sort by created_at or total, 25 per page"]
Table size: [e.g. "30 million rows"]

Please:
1. Explain why OFFSET pagination slows down on deep pages and can skip or repeat rows when data changes.
2. Design keyset (cursor) pagination: the cursor contents (sort value plus a unique tiebreaker like id), how it's encoded, and how next and previous pages work.
3. Write the SQL and the ORM code for each supported sort, using row comparisons such as (created_at, id) < (cursor values).
4. Whitelist sort fields and filters, validate all inputs, and use parameter binding.
5. Design the composite indexes needed for each filter and sort combination, and estimate their impact. Say which combinations to refuse rather than support slowly.
6. Define the response shape (items, next_cursor, has_more) and how to handle a total count without a slow COUNT(*) on every request.
7. Write test cases: ties in the sort column, rows inserted between page loads, an invalid cursor, and the last page.

Output: the API contract, the SQL and ORM code, the index plan with estimated impact, and the test cases.`,
  },
  {
    id: "data-transactions-race-conditions",
    title: "Fix race conditions with transactions and locks",
    category: "ORMs & APIs",
    level: "Advanced",
    summary:
      "Finds the read-then-write bugs that cause overselling or double charges, and fixes them with the right transaction and locking.",
    tags: ["transactions", "concurrency", "locking"],
    prompt: `I think my app has a race condition in the database layer. Help me find and fix it.

Database: [PostgreSQL 16 / MySQL 8 / SQLite]
ORM: [Prisma / Drizzle / Eloquent / another]
Schema: [paste CREATE TABLE statements for the tables involved]
Code: [paste the function, e.g. "reserve stock and create an order", "apply a coupon", "transfer credits"]
Symptom: [e.g. "stock went negative under load", "a coupon was used twice", "duplicate rows from double clicks"]

Please:
1. Describe the exact interleaving of two concurrent requests that causes the bug, step by step.
2. Compare fixes: an atomic UPDATE with a condition (e.g. SET stock = stock - 1 WHERE stock > 0), SELECT ... FOR UPDATE inside a transaction, a unique constraint, optimistic locking with a version column, or a stricter isolation level with retries.
3. Recommend one and write the code in my ORM, including the transaction wrapper and how it handles a failure or retry.
4. Explain the deadlock risk of the chosen approach and how to keep lock order consistent.
5. Add an idempotency key if the same request can be sent twice (double clicks, webhook retries).
6. Write a test that fires concurrent requests and asserts the invariant holds (e.g. stock never below zero).

Output: the interleaving diagram as numbered steps, the comparison table (Fix | Pros | Cons), the fixed code and the concurrency test.`,
  },
];
