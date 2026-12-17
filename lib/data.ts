// Demo people + seed reviews. In production these rows live in Supabase
// (see supabase/schema.sql); the seed only fills the demo when no
// Supabase project is configured yet.
export type Role = "manager" | "employee";
export type Employee = { id: string; name: string; dept: string; title: string };
export type Review = {
  id: string; employee_id: string; month: string; // YYYY-MM
  output_quality: number; attendance: number; teamwork: number;
  comment: string; created_at: string;
};

export const EMPLOYEES: Employee[] = [
  ["Priya Sharma","Engineering","Frontend Developer"],["Rahul Verma","Engineering","Backend Developer"],
  ["Sneha Patel","Design","Product Designer"],["Arjun Mehta","Engineering","Full Stack Developer"],
  ["Kavita Singh","Operations","Ops Executive"],["Vikram Rao","Sales","Sales Executive"],
  ["Ananya Iyer","Engineering","QA Engineer"],["Rohan Gupta","Marketing","Content Marketer"],
  ["Meera Nair","Design","UI Designer"],["Karan Malhotra","Sales","Account Manager"],
  ["Divya Reddy","Operations","Support Lead"],["Aditya Joshi","Engineering","DevOps Engineer"],
  ["Pooja Kulkarni","Marketing","SEO Specialist"],["Nikhil Bose","Engineering","Mobile Developer"],
  ["Shreya Das","Design","UX Researcher"],["Manish Tiwari","Operations","Logistics Coordinator"],
  ["Ishita Kapoor","Sales","Business Developer"],["Varun Chopra","Engineering","Data Analyst"],
  ["Neha Agarwal","Marketing","Social Media Executive"],["Sahil Khan","Operations","Admin Executive"],
].map(([name, dept, title], i) => ({ id: `emp-${i + 1}`, name, dept, title }));

// Hardcoded demo logins (brief allows this). Password for both: demo123
export const USERS = [
  { email: "manager@crystal.test", password: "demo123", role: "manager" as Role, name: "Aisha Khan (Manager)", employee_id: "" },
  { email: "priya@crystal.test", password: "demo123", role: "employee" as Role, name: "Priya Sharma", employee_id: "emp-1" },
];

const COMMENTS = [
  "Delivered work on time and helped teammates unblock issues.",
  "Good month overall. Quality is steady, communication can be faster.",
  "Strong ownership this month, keep the same pace.",
  "Some delays in handover. Needs closer follow-up next month.",
  "Excellent collaboration and reliable attendance.",
  "Output dipped a little; focus on prioritising the top tasks.",
];

// Deterministic seed: Sep-Nov 2026 review for every employee, so the
// manager dashboard and employee timeline have real history to show.
export function seedReviews(): Review[] {
  const months = ["2026-09", "2026-10", "2026-11"];
  const rows: Review[] = [];
  EMPLOYEES.forEach((e, i) => {
    months.forEach((month, m) => {
      const base = 3 + ((i + m) % 3); // 3..5 pattern, varies per person/month
      rows.push({
        id: `seed-${e.id}-${month}`, employee_id: e.id, month,
        output_quality: Math.min(5, base), attendance: Math.min(5, base + (i % 2)),
        teamwork: Math.max(2, base - (m === 1 && i % 4 === 0 ? 1 : 0)),
        comment: COMMENTS[(i + m) % COMMENTS.length],
        created_at: `${month}-28T10:00:00.000Z`,
      });
    });
  });
  return rows;
}

export const avg = (r: Review) => (r.output_quality + r.attendance + r.teamwork) / 3;
// Current month as YYYY-MM, so the review form rolls over by itself.
export const CURRENT_MONTH = new Date().toISOString().slice(0, 7);
export const monthLabel = (m: string) =>
  new Date(m + "-02T00:00:00").toLocaleDateString("en-IN", { month: "short", year: "numeric" });
