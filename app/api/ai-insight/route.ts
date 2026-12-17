import { NextResponse } from "next/server";

// AI Feedback Coach — the one AI feature, chosen because managers often
// write rushed, vague or harsh comments. It reads the draft scores,
// the draft comment and past months, then returns: a trend summary, a
// risk flag, a suggested focus for next month, and a clearer rewrite
// of the comment the manager can apply in one click.
// Provider: Google Gemini (free tier) when GEMINI_API_KEY is set.
// Without a key it runs a small rule-based analysis and labels itself
// as fallback, so the demo never pretends AI ran when it did not.

type Body = {
  name: string;
  draft: { output_quality: number; attendance: number; teamwork: number; comment: string };
  history: { month: string; avg: number; comment: string }[];
};

function fallback(b: Body) {
  const avg = (b.draft.output_quality + b.draft.attendance + b.draft.teamwork) / 3;
  const last = b.history[b.history.length - 1]?.avg;
  const trend = last == null ? "no past data" : avg > last + 0.2 ? "improving" : avg < last - 0.2 ? "declining" : "steady";
  const weakest = [["output quality", b.draft.output_quality], ["attendance", b.draft.attendance], ["teamwork", b.draft.teamwork]]
    .sort((a, c) => Number(a[1]) - Number(c[1]))[0][0];
  const harsh = /\b(bad|poor|lazy|careless|always|never)\b/i.test(b.draft.comment);
  return {
    source: "fallback",
    summary: `${b.name} is ${trend} (this month ${avg.toFixed(1)}/5${last ? `, last month ${last.toFixed(1)}/5` : ""}). Weakest area: ${weakest}.`,
    risk: avg < 3 || trend === "declining" ? "Needs attention: check in with them this week, do not wait for next month." : "No risk flag.",
    focus: `Next month focus: improve ${weakest} with one clear, measurable goal.`,
    rewrite: b.draft.comment
      ? `${harsh ? "This month had some challenges. " : ""}${b.draft.comment.replace(/\b(always|never)\b/gi, "often").replace(/^./, (c) => c.toUpperCase()).replace(/\.?$/, ".")} Next month, let us focus on ${weakest} together.`
      : `Steady month overall. Next month, let us focus on ${weakest} together.`,
  };
}

export async function POST(req: Request) {
  const b = (await req.json()) as Body;
  const key = process.env.GEMINI_API_KEY;
  if (!key) return NextResponse.json(fallback(b));
  try {
    const prompt = `You are a feedback coach for a manager. Employee: ${b.name}. Draft scores /5: output ${b.draft.output_quality}, attendance ${b.draft.attendance}, teamwork ${b.draft.teamwork}. Draft comment: "${b.draft.comment}". Past months: ${JSON.stringify(b.history)}. Reply ONLY JSON: {"summary":"trend in 1-2 lines","risk":"risk flag or No risk flag.","focus":"one measurable next-month focus","rewrite":"clearer, kind, specific version of the comment"}`;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
      { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }) });
    if (!res.ok) throw new Error(`Gemini ${res.status}`);
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = JSON.parse(text);
    return NextResponse.json({ source: "gemini", ...parsed });
  } catch {
    return NextResponse.json(fallback(b)); // honest fallback, labelled in UI
  }
}
