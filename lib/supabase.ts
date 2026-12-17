import type { Review } from "./data";

// Supabase via its REST API (no SDK needed for two calls).
// Set NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY and run
// supabase/schema.sql once; until then the app uses local demo storage
// and says so on screen.
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const supabaseConfigured = Boolean(URL_ && KEY);

const headers = () => ({
  apikey: KEY!, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json",
});

export async function fetchReviews(): Promise<Review[] | null> {
  if (!supabaseConfigured) return null;
  const res = await fetch(`${URL_}/rest/v1/reviews?select=*&order=month.asc`, { headers: headers() });
  if (!res.ok) return null;
  return res.json();
}

export async function saveReview(r: Review): Promise<boolean> {
  if (!supabaseConfigured) return false;
  // One row per employee per month: unique(employee_id, month) + merge.
  const res = await fetch(`${URL_}/rest/v1/reviews?on_conflict=employee_id,month`, {
    method: "POST",
    headers: { ...headers(), Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify(r),
  });
  return res.ok;
}
