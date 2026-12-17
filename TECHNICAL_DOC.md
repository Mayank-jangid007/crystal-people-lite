# Crystal People (Lite) — Technical Document (one page)

**Stack:** Next.js 15 + React 19 + TypeScript, plain CSS, Supabase (Postgres
via REST), Google Gemini free tier for AI, deployed on Vercel.

**How it works.** One page app with two role views behind a simple hardcoded
login (brief allowed this). Manager sees all 20 people, completion for the
current month, team average and an at-risk count; selects a person, scores
Output Quality / Attendance / Teamwork 1–5, writes a comment, saves.
Employee sees only their own average, trend and feedback timeline. Data model
is one `reviews` table: one row per employee per month
(`unique(employee_id, month)`), three score columns with 1–5 checks, comment,
timestamp. Saving the same month again upserts instead of duplicating.
`lib/supabase.ts` uses Supabase REST directly (no SDK needed for two calls).
If Supabase env vars are absent the app falls back to labelled demo storage
(localStorage + seed history) so reviewers can still test every flow; the
on-screen banner states which storage is live. `supabase/schema.sql` creates
the table with RLS enabled; demo policies are open for the prototype and are
marked to be tightened with Supabase Auth (manager writes, employee reads own
rows) before real use.

**Why AI here.** I used AI as a *feedback coach for the manager*, not as
decoration. The real pain in monthly check-ins is rushed, vague or harsh
comments and missed downward trends. The coach reads draft scores + draft
comment + past months and returns four things: trend summary, risk flag
(declining / low average → check in this week), one measurable next-month
focus, and a clearer, kinder rewrite of the comment that the manager can
apply in one click. Employees get the same engine as a growth summary.
Provider is Gemini (free tier) via a server route so the key never reaches
the browser; without a key it runs a labelled rule-based fallback instead of
faking AI output.

**Trade-offs / with more time.** Real auth (Supabase Auth + per-row RLS),
employee table in DB instead of seed list, month picker for back-dated
reviews, email reminders for pending reviews, charts per criterion, and
manager-vs-manager calibration view. I kept scope to the brief: working
prototype, both dashboards, storage, one genuinely useful AI feature.
