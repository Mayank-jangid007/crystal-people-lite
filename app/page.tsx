"use client";
import { useEffect, useMemo, useState } from "react";
import { EMPLOYEES, USERS, seedReviews, avg, CURRENT_MONTH, monthLabel, type Review, type Role } from "@/lib/data";
import { supabaseConfigured, fetchReviews, saveReview } from "@/lib/supabase";

type User = (typeof USERS)[number];
type Insight = { source: string; summary: string; risk: string; focus: string; rewrite: string };

export default function Page() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("manager@crystal.test");
  const [password, setPassword] = useState("demo123");
  const [err, setErr] = useState("");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [storage, setStorage] = useState("loading");

  // Load reviews: Supabase when configured, else local demo storage.
  useEffect(() => {
    (async () => {
      const remote = await fetchReviews().catch(() => null);
      if (remote && remote.length) { setReviews(remote); setStorage("Supabase"); return; }
      const local = localStorage.getItem("crystal-reviews");
      setReviews(local ? JSON.parse(local) : seedReviews());
      setStorage(supabaseConfigured ? "Supabase empty — showing demo seed" : "Demo storage (browser) — Supabase not configured yet");
    })();
  }, []);

  const persist = (rows: Review[]) => { setReviews(rows); localStorage.setItem("crystal-reviews", JSON.stringify(rows)); };

  function login(e?: React.FormEvent) {
    e?.preventDefault();
    const u = USERS.find((x) => x.email === email.trim().toLowerCase() && x.password === password);
    if (!u) { setErr("Wrong email or password. Use a demo login below."); return; }
    setErr(""); setUser(u);
  }

  if (!user) return (
    <main className="wrap"><div className="card login">
      <h1>Crystal People (Lite)</h1>
      <p className="sub">Monthly performance check-ins for a team of 20.</p>
      <form onSubmit={login}>
        <label>Email<input value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {err && <p className="err">{err}</p>}
        <button className="btn" style={{ width: "100%" }}>Log in</button>
      </form>
      <p className="lbl" style={{ marginTop: 16 }}>Demo logins (password demo123):</p>
      <div className="row">
        <button className="btn2" onClick={() => { setEmail("manager@crystal.test"); setPassword("demo123"); setUser(USERS[0]); }}>Manager</button>
        <button className="btn2" onClick={() => { setEmail("priya@crystal.test"); setPassword("demo123"); setUser(USERS[1]); }}>Employee (Priya)</button>
      </div>
    </div></main>
  );

  return (
    <main className="wrap">
      <div className="top">
        <div><h1>Crystal People (Lite)</h1><p className="sub">{user.name} · {user.role}</p></div>
        <button className="btn2" onClick={() => setUser(null)}>Log out</button>
      </div>
      <div className="note">Storage: {storage}. Seed history Sep–Nov 2026 is demo data.</div>
      {user.role === "manager"
        ? <Manager reviews={reviews} persist={persist} />
        : <EmployeeView reviews={reviews} employeeId={user.employee_id} />}
    </main>
  );
}

function useInsight() {
  const [insight, setInsight] = useState<Insight | null>(null);
  const [busy, setBusy] = useState(false);
  async function run(name: string, draft: InsightDraft, history: Review[]) {
    setBusy(true); setInsight(null);
    try {
      const res = await fetch("/api/ai-insight", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, draft, history: history.map((r) => ({ month: r.month, avg: +avg(r).toFixed(2), comment: r.comment })) }),
      });
      if (!res.ok) throw new Error("AI request failed");
      setInsight(await res.json());
    } catch {
      // Show a clear message instead of leaving the button stuck on Thinking.
      setInsight({ source: "fallback", summary: "AI coach could not be reached. Please try again.",
        risk: "", focus: "", rewrite: draft.comment });
    } finally { setBusy(false); }
  }
  return { insight, busy, run, setInsight };
}
type InsightDraft = { output_quality: number; attendance: number; teamwork: number; comment: string };

function InsightBox({ insight, onApply }: { insight: Insight; onApply?: (t: string) => void }) {
  return <div className="card" style={{ marginTop: 12 }}>
    <b>AI Feedback Coach</b> <span className="pill">{insight.source === "gemini" ? "Gemini" : "fallback analysis (no AI key set)"}</span>
    <p>{insight.summary}</p><p>{insight.risk}</p><p>{insight.focus}</p>
    <p className="lbl">Suggested comment:</p><p>“{insight.rewrite}”</p>
    {onApply && <button className="btn2" onClick={() => onApply(insight.rewrite)}>Use this comment</button>}
  </div>;
}

function Manager({ reviews, persist }: { reviews: Review[]; persist: (r: Review[]) => void }) {
  const [sel, setSel] = useState(EMPLOYEES[0].id);
  const [q, setQ] = useState(""); const [dept, setDept] = useState("All");
  const [scores, setScores] = useState({ output_quality: 4, attendance: 4, teamwork: 4 });
  const [comment, setComment] = useState(""); const [msg, setMsg] = useState("");
  const { insight, busy, run, setInsight } = useInsight();

  // Switching employee clears the draft, so one person's comment
  // can never be saved under another person's name.
  function selectEmployee(id: string) {
    setSel(id); setScores({ output_quality: 4, attendance: 4, teamwork: 4 });
    setComment(""); setMsg(""); setInsight(null);
  }

  const emp = EMPLOYEES.find((e) => e.id === sel)!;
  const history = reviews.filter((r) => r.employee_id === sel).sort((a, b) => a.month.localeCompare(b.month));
  const doneThisMonth = new Set(reviews.filter((r) => r.month === CURRENT_MONTH).map((r) => r.employee_id));
  const teamAvg = reviews.length ? reviews.reduce((s, r) => s + avg(r), 0) / reviews.length : 0;
  const atRisk = EMPLOYEES.filter((e) => {
    const h = reviews.filter((r) => r.employee_id === e.id).sort((a, b) => a.month.localeCompare(b.month));
    const last = h[h.length - 1]; return last && avg(last) < 3.4;
  }).length;
  const list = EMPLOYEES.filter((e) =>
    (dept === "All" || e.dept === dept) && e.name.toLowerCase().includes(q.toLowerCase()));

  async function save() {
    if (!comment.trim()) { setMsg("Write a comment first — every review needs one."); return; }
    const row: Review = { id: `rev-${sel}-${CURRENT_MONTH}`, employee_id: sel, month: CURRENT_MONTH,
      ...scores, comment: comment.trim(), created_at: new Date().toISOString() };
    const rows = [...reviews.filter((r) => !(r.employee_id === sel && r.month === CURRENT_MONTH)), row];
    persist(rows);
    const remote = await saveReview(row).catch(() => false);
    setMsg(`Saved ${emp.name}'s ${monthLabel(CURRENT_MONTH)} review${remote ? " to Supabase" : " (demo storage)"}.`);
    setComment("");
  }

  return <>
    <div className="grid">
      <div className="card"><div className="big">{EMPLOYEES.length}</div><div className="lbl">Team members</div></div>
      <div className="card"><div className="big">{teamAvg.toFixed(1)}/5</div><div className="lbl">Team average (all months)</div></div>
      <div className="card"><div className="big">{doneThisMonth.size}/{EMPLOYEES.length}</div><div className="lbl">{monthLabel(CURRENT_MONTH)} reviews done</div></div>
      <div className="card"><div className="big">{atRisk}</div><div className="lbl">Need attention (latest avg &lt; 3.4)</div></div>
    </div>
    <div className="layout">
      <section className="card">
        <h2 style={{ marginTop: 0 }}>Team</h2>
        <div className="row">
          <input placeholder="Search name…" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 2 }} />
          <select value={dept} onChange={(e) => setDept(e.target.value)} style={{ flex: 1 }}>
            {["All", ...new Set(EMPLOYEES.map((e) => e.dept))].map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <table><thead><tr><th>Name</th><th>Dept</th><th>Latest</th><th>{monthLabel(CURRENT_MONTH)}</th></tr></thead>
        <tbody>{list.map((e) => {
          const h = reviews.filter((r) => r.employee_id === e.id).sort((a, b) => a.month.localeCompare(b.month));
          const last = h[h.length - 1];
          return <tr key={e.id} className={`click ${sel === e.id ? "sel" : ""}`} onClick={() => selectEmployee(e.id)}>
            <td>{e.name}<div className="lbl">{e.title}</div></td><td>{e.dept}</td>
            <td>{last ? `${avg(last).toFixed(1)}/5` : "—"}</td>
            <td>{doneThisMonth.has(e.id) ? <span className="pill ok">Done</span> : <span className="pill warn">Pending</span>}</td></tr>;
        })}</tbody></table>
      </section>
      <section>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{monthLabel(CURRENT_MONTH)} review — {emp.name}</h2>
          {(["output_quality", "attendance", "teamwork"] as const).map((k) => (
            <div className="score" key={k}>
              <span style={{ width: 130 }}>{k.replace("_", " ")}</span>
              <input type="range" min={1} max={5} step={1} value={scores[k]}
                onChange={(e) => setScores({ ...scores, [k]: +e.target.value })} />
              <b>{scores[k]}/5</b>
            </div>))}
          <label>Comment<textarea rows={4} value={comment} onChange={(e) => setComment(e.target.value)}
            placeholder="What went well? What should improve next month?" /></label>
          <div className="row">
            <button className="btn" onClick={save}>Save review</button>
            <button className="btn2" disabled={busy}
              onClick={() => run(emp.name, { ...scores, comment }, history)}>
              {busy ? "Thinking…" : "AI Feedback Coach"}</button>
          </div>
          {msg && <p className="ok">{msg}</p>}
          {insight && <InsightBox insight={insight} onApply={setComment} />}
        </div>
        <History history={history} />
      </section>
    </div>
  </>;
}

function History({ history }: { history: Review[] }) {
  return <div className="card" style={{ marginTop: 16 }}>
    <h2 style={{ marginTop: 0 }}>Score history</h2>
    {history.length === 0 && <p className="sub">No reviews yet.</p>}
    <div className="timeline">
      {[...history].reverse().map((r) => <div key={r.id}>
        <b>{monthLabel(r.month)}</b> · {avg(r).toFixed(1)}/5
        <div className="lbl">Output {r.output_quality} · Attendance {r.attendance} · Teamwork {r.teamwork}</div>
        <div className="bar" style={{ margin: "6px 0" }}><i style={{ width: `${avg(r) * 20}%` }} /></div>
        <p style={{ margin: 0 }}>“{r.comment}”</p>
      </div>)}
    </div>
  </div>;
}

function EmployeeView({ reviews, employeeId }: { reviews: Review[]; employeeId: string }) {
  const emp = EMPLOYEES.find((e) => e.id === employeeId)!;
  const history = useMemo(() => reviews.filter((r) => r.employee_id === employeeId)
    .sort((a, b) => a.month.localeCompare(b.month)), [reviews, employeeId]);
  const { insight, busy, run } = useInsight();
  const last = history[history.length - 1];
  const overall = history.length ? history.reduce((s, r) => s + avg(r), 0) / history.length : 0;
  return <>
    <div className="grid">
      <div className="card"><div className="big">{overall.toFixed(1)}/5</div><div className="lbl">Your overall average</div></div>
      <div className="card"><div className="big">{last ? `${avg(last).toFixed(1)}/5` : "—"}</div><div className="lbl">Latest month ({last ? monthLabel(last.month) : ""})</div></div>
      <div className="card"><div className="big">{history.length}</div><div className="lbl">Reviews received</div></div>
    </div>
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Your trend</h2>
      <div className="row" style={{ alignItems: "flex-end", gap: 18 }}>
        {history.map((r) => <div key={r.id} style={{ textAlign: "center" }}>
          <div style={{ width: 44, height: avg(r) * 26, background: "#2f7cf6", borderRadius: 6, margin: "0 auto" }} />
          <div className="lbl">{monthLabel(r.month)}<br />{avg(r).toFixed(1)}</div></div>)}
      </div>
      <button className="btn2" style={{ marginTop: 14 }} disabled={busy || !last}
        onClick={() => last && run(emp.name, last, history.slice(0, -1))}>
        {busy ? "Thinking…" : "AI growth summary"}</button>
      {insight && <InsightBox insight={insight} />}
    </div>
    <History history={history} />
  </>;
}
