// ai.js — the rival skip: reads the house and picks draw, guard or take-out.
"use strict";

// Candidate deliveries the AI weighs up, each simulated on the real sheet.
function aiCandidates(stones, team) {
  const foe = team === "teal" ? "coral" : "teal";
  const counting = scoreEnd(stones);
  const list = [];
  const add = (kind, aimY, weight, curl, sweepFrom) =>
    list.push({ kind, aimY, weight, curl, sweepFrom: sweepFrom ?? null });
  // Draws to the button, both curls, with and without sweeping help.
  for (const curl of [-1, 1]) {
    add("draw", SHEET.houseY - curl * 46, WEIGHTS.draw, curl);
    add("draw", SHEET.houseY - curl * 46, WEIGHTS.draw - 18, curl, 560);
    add("freeze", SHEET.houseY - curl * 30, WEIGHTS.draw + 26, curl);
  }
  // Guards in front of the house when we already count.
  if (counting.team === team) {
    add("guard", SHEET.houseY - 70, WEIGHTS.guard, 1);
    add("guard", SHEET.houseY + 70, WEIGHTS.guard, -1);
    add("guard", SHEET.houseY, WEIGHTS.guard + 14, 1);
  }
  // Take-outs on the opponent's counting stones, hardest first.
  const targets = stones
    .filter(s => s.team === foe && !s.out && distToButton(s) <= SHEET.houseR + SHEET.stoneR)
    .sort((a, b) => distToButton(a) - distToButton(b));
  for (const t of targets.slice(0, 3)) {
    add("takeout", t.y, WEIGHTS.takeout, t.y < SHEET.houseY ? 1 : -1);
    add("takeout", t.y + (t.y < SHEET.houseY ? 14 : -14), WEIGHTS.firm, t.y < SHEET.houseY ? 1 : -1);
  }
  // Peel a guard that blocks the draw path.
  const guards = stones.filter(s => s.team === foe && !s.out &&
    s.x > SHEET.hogX && s.x < SHEET.houseX - SHEET.houseR && Math.abs(s.y - SHEET.houseY) < 90);
  for (const g of guards.slice(0, 2)) add("peel", g.y, WEIGHTS.takeout, 1);
  return list;
}

function ratePosition(stones, team) {
  const foe = team === "teal" ? "coral" : "teal";
  const result = scoreEnd(stones);
  let value = 0;
  if (result.team === team) value += 100 + result.points * 55;
  if (result.team === foe) value -= 100 + result.points * 55;
  for (const s of stones) {
    if (s.out) continue;
    const d = distToButton(s);
    const closeness = Math.max(0, 1 - d / (SHEET.houseR * 1.6));
    value += (s.team === team ? 1 : -1) * closeness * 22;
    if (s.team === team && s.x > SHEET.hogX && s.x < SHEET.houseX - SHEET.houseR &&
        Math.abs(s.y - SHEET.houseY) < 80) value += 9; // a useful guard
  }
  return value;
}

// Pick the delivery whose simulated end position rates best, with a
// skip's preference for the shot the situation calls for.
function chooseAiShot(stones, team, stonesLeft, hasHammer) {
  let best = null;
  for (const cand of aiCandidates(stones, team)) {
    const sim = simulateShot(stones, team, cand.aimY, cand.weight, cand.curl, cand.sweepFrom);
    let value = ratePosition(sim.stones, team);
    if (cand.kind === "takeout") value += 6;
    if (cand.kind === "guard" && stonesLeft > 2) value += 5;
    if (hasHammer && stonesLeft === 1 && cand.kind === "draw") value += 8;
    if (!best || value > best.value) best = { ...cand, value };
  }
  return best;
}
if (typeof module !== "undefined") module.exports = { aiCandidates, ratePosition, chooseAiShot };
