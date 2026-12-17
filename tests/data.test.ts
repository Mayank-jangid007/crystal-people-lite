import test from "node:test";
import assert from "node:assert";
import { EMPLOYEES, seedReviews, avg } from "../lib/data.ts";

test("team has 20 people", () => assert.equal(EMPLOYEES.length, 20));
test("seed gives every employee 3 months, scores in 1..5", () => {
  const rows = seedReviews();
  assert.equal(rows.length, 60);
  for (const r of rows) for (const v of [r.output_quality, r.attendance, r.teamwork])
    assert.ok(v >= 1 && v <= 5);
});
test("one seed row per employee per month", () => {
  const keys = new Set(seedReviews().map((r) => r.employee_id + r.month));
  assert.equal(keys.size, 60);
});
test("avg is mean of three scores", () => {
  assert.equal(avg({ output_quality: 5, attendance: 4, teamwork: 3 } as never), 4);
});
