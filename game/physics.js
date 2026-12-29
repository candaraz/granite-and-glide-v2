// physics.js — stone sliding, curl, sweeping and collisions on the sheet.
"use strict";
const SHEET = {
  width: 1280, height: 720,
  houseX: 950, houseY: 360, houseR: 168,
  hackX: 150, hackY: 360, stoneR: 26,
  hogX: 420, backX: 1160, sideTop: 92, sideBottom: 628
};
const WEIGHTS = { guard: 262, draw: 320, firm: 384, takeout: 468 };

function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, curl: 0, spin: 0, moving: false, out: false, trail: [] };
}
function speedOf(s) { return Math.hypot(s.vx, s.vy); }
function distToButton(s) { return Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY); }

function launchStone(stone, aimY, weight, curl) {
  const dx = SHEET.houseX - stone.x, dy = aimY - stone.y;
  const d = Math.hypot(dx, dy);
  stone.vx = dx / d * weight;
  stone.vy = dy / d * weight;
  stone.curl = curl;
  stone.moving = true;
  stone.trail = [];
}

// One physics step. Sweeping lowers friction and straightens the curl,
// so a swept stone travels farther on a straighter line.
function stepStone(s, dt, sweeping) {
  if (!s.moving) return;
  const sp = speedOf(s);
  if (sp < 4) { s.vx = 0; s.vy = 0; s.moving = false; return; }
  const friction = sweeping ? 34 : 58;
  const curlAccel = s.curl * (sweeping ? 5 : 15) * Math.min(1, 90 / Math.max(sp, 1));
  const px = -s.vy / sp, py = s.vx / sp;
  s.vx += px * curlAccel * dt;
  s.vy += py * curlAccel * dt;
  const dec = Math.max(0, sp - friction * dt) / sp;
  s.vx *= dec; s.vy *= dec;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.spin += s.curl * dt * 2.2;
  s.trail.push({ x: s.x, y: s.y });
  if (s.trail.length > 90) s.trail.shift();
  if (s.x > SHEET.backX + 60 || s.y < SHEET.sideTop - 30 || s.y > SHEET.sideBottom + 30) {
    s.out = true; s.moving = false;
  }
}

function collideStones(a, b) {
  if (a.out || b.out) return false;
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy), min = SHEET.stoneR * 2;
  if (d === 0 || d >= min) return false;
  const nx = dx / d, ny = dy / d;
  const overlap = (min - d) / 2;
  a.x -= nx * overlap; a.y -= ny * overlap;
  b.x += nx * overlap; b.y += ny * overlap;
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return true;
  const e = 0.92;
  const impulse = rel * (1 + e) / 2;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  a.moving = speedOf(a) > 4;
  b.moving = speedOf(b) > 4;
  b.curl = a.curl * 0.4;
  return true;
}

function stepAll(stones, dt, sweepingTeam) {
  let anyMoving = false, hit = false;
  for (const s of stones) {
    stepStone(s, dt, s.team === sweepingTeam);
    if (s.moving) anyMoving = true;
  }
  for (let i = 0; i < stones.length; i++)
    for (let j = i + 1; j < stones.length; j++)
      if (collideStones(stones[i], stones[j])) hit = true;
  return { anyMoving, hit };
}

// Stones in the house, closest first; only the closest team's stones count,
// and only those closer than the opponent's best.
function scoreEnd(stones) {
  const inHouse = stones
    .filter(s => !s.out && distToButton(s) <= SHEET.houseR + SHEET.stoneR)
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!inHouse.length) return { team: null, points: 0, counting: [] };
  const winner = inHouse[0].team;
  const counting = [];
  for (const s of inHouse) {
    if (s.team !== winner) break;
    counting.push(s);
  }
  return { team: winner, points: counting.length, counting };
}

// Simulate a delivery without touching the real stones (aim preview + AI).
function simulateShot(stones, team, aimY, weight, curl, sweepFrom) {
  const copies = stones.map(s => ({ ...s, trail: [] }));
  const shot = makeStone(team, SHEET.hackX, SHEET.hackY);
  launchStone(shot, aimY, weight, curl);
  copies.push(shot);
  for (let t = 0; t < 14; t += 1 / 60) {
    const sweeping = sweepFrom !== null && shot.x > sweepFrom;
    if (!stepAll(copies, 1 / 60, sweeping ? team : null).anyMoving) break;
  }
  return { shot, stones: copies };
}
if (typeof module !== "undefined") module.exports = { SHEET, WEIGHTS, makeStone, launchStone, stepAll, scoreEnd, simulateShot, distToButton };
