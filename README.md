# Crystal People (Lite)

Monthly performance check-ins for a team of 20. Built for the Crystal Group
Junior Full Stack Developer take-home assignment.

## Demo logins
- Manager: `manager@crystal.test` / `demo123`
- Employee: `priya@crystal.test` / `demo123`
(or use the one-click demo buttons)

## What it does
- **Manager dashboard** — team of 20 with search + department filter, team
  average, this-month completion (x/20), "need attention" count. Click a
  person, score Output Quality / Attendance / Teamwork (1–5), write a
  comment, save. One review per employee per month (saving again updates it).
- **Employee dashboard** — own average, latest month, trend bars, full
  feedback timeline.
- **AI Feedback Coach** — reads the draft scores, draft comment and past
  months; returns trend summary, risk flag, a measurable next-month focus,
  and a clearer rewrite of the comment (one click to apply). See
  TECHNICAL_DOC.md for why this use of AI.

## Run locally
```bash
npm install
npm run dev
```

## Supabase setup (storage)
The app talks to Supabase over its REST API (`lib/supabase.ts`).
1. Create a free Supabase project.
2. Run `supabase/schema.sql` in the SQL editor (creates `reviews`,
   unique per employee+month, RLS on with demo policies).
3. Set env vars (locally in `.env.local`, on Vercel in project settings):
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
Until those are set, the app runs on clearly-labelled demo storage
(browser localStorage + Sep–Nov 2026 seed history) so the prototype is
reviewable end-to-end. The banner on screen always says which storage is live.

## AI setup
Set `GEMINI_API_KEY` (free tier) on the server to enable Gemini.
Without it, `/api/ai-insight` runs a small rule-based analysis and the UI
labels it "fallback analysis (no AI key set)" — it never pretends AI ran.

## Tests
```bash
npm test        # seed/team invariants
npm run typecheck
```
