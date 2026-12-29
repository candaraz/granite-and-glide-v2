// main.js — match flow: 4 ends, alternating throws, hammer, AI rival.
"use strict";
const canvas = document.getElementById("rink");
const ctx = canvas.getContext("2d");
const STONES_PER_END = 6, ENDS = 4;

const game = {
  stones: [], end: 1, thrown: { teal: 0, coral: 0 },
  score: { teal: 0, coral: 0 }, endScores: { teal: [], coral: [] },
  hammer: "teal", turn: "coral", phase: "aim", // aim | charge | slide | endbanner | matchover
  aimY: SHEET.houseY, curl: 1, charge: 0, chargeDir: 1,
  active: null, sweeping: false, banner: "", bannerSub: "", bannerUntil: 0,
  tick: 0, aiTimer: 0, lastHitAt: 0
};

let audioCtx = null;
function beep(freq, dur, type, gain) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* sound is decoration */ }
}
const stoneClack = () => { beep(190, 0.09, "square", 0.05); beep(1200, 0.05, "triangle", 0.03); };
const sweepNoise = () => beep(700 + Math.random() * 300, 0.05, "sawtooth", 0.012);

function other(team) { return team === "teal" ? "coral" : "teal"; }
function stonesLeft(team) { return STONES_PER_END - game.thrown[team]; }
function currentThrower() {
  // Hammer team throws last: the other team opens the end.
  const total = game.thrown.teal + game.thrown.coral;
  return total % 2 === 0 ? other(game.hammer) : game.hammer;
}

function startEnd() {
  game.stones = [];
  game.thrown = { teal: 0, coral: 0 };
  game.active = null;
  game.phase = "aim";
  game.charge = 0;
  showBanner("END " + game.end, TEAM_STYLE[game.hammer].name + " HAS THE HAMMER", 1500);
  updateScoreboard();
}
function showBanner(text, sub, ms) {
  game.banner = text; game.bannerSub = sub || "";
  game.bannerUntil = performance.now() + (ms || 1600);
  const el = document.getElementById("banner");
  el.innerHTML = text + (sub ? "<small>" + sub + "</small>" : "");
  el.style.display = "block";
}
function hideBanner() { document.getElementById("banner").style.display = "none"; }

function updateScoreboard() {
  const cells = team => Array.from({ length: ENDS }, (_, i) =>
    `<div class="cell">${game.endScores[team][i] ?? ""}</div>`).join("");
  const row = team => `<div class="row team"><div class="dot ${team}"></div>
    <div>${TEAM_STYLE[team].name}${team === "teal" ? " (YOU)" : " (AI)"}</div>
    ${game.hammer === team ? '<div class="hammer">HAMMER</div>' : ""}
    <div class="ends">${cells(team)}</div><div class="total">${game.score[team]}</div></div>`;
  document.getElementById("scoreboard").innerHTML =
    `<div class="row endline"><div>END ${Math.min(game.end, ENDS)} / ${ENDS}</div>
     <div style="margin-left:auto">${stonesLeft("teal")} stones left</div></div>` +
    row("teal") + row("coral");
}

function deliver(team, aimY, weight, curl, sweepPlan) {
  const stone = makeStone(team, SHEET.hackX, SHEET.hackY);
  launchStone(stone, aimY, weight, curl);
  game.stones.push(stone);
  game.active = stone;
  game.thrown[team]++;
  game.phase = "slide";
  game.sweepPlan = sweepPlan || null;
  beep(320, 0.12, "triangle", 0.05);
  updateScoreboard();
}

function finishThrow() {
  game.active = null;
  game.sweeping = false;
  document.getElementById("sweepBtn").classList.remove("on");
  if (game.thrown.teal + game.thrown.coral >= STONES_PER_END * 2) return finishEnd();
  game.phase = "aim";
  game.charge = 0;
  game.aiTimer = 0;
  updateScoreboard();
}

function finishEnd() {
  const result = scoreEnd(game.stones);
  for (const team of ["teal", "coral"]) {
    const pts = result.team === team ? result.points : 0;
    game.endScores[team].push(pts);
    game.score[team] += pts;
  }
  if (result.team) game.hammer = other(result.team); // scored-on team gets hammer; blank keeps it
  const text = result.team
    ? "END " + game.end + ": " + TEAM_STYLE[result.team].name + " +" + result.points
    : "END " + game.end + ": BLANK";
  const sub = result.team
    ? TEAM_STYLE[game.hammer].name + " TAKES THE HAMMER"
    : "HAMMER STAYS WITH " + TEAM_STYLE[game.hammer].name;
  game.phase = "endbanner";
  showBanner(text, sub, 2600);
  beep(result.team === "teal" ? 660 : 330, 0.35, "triangle", 0.07);
  updateScoreboard();
  setTimeout(() => {
    if (game.end >= ENDS) return finishMatch();
    game.end++;
    startEnd();
  }, 2600);
}

function finishMatch() {
  game.phase = "matchover";
  const winner = game.score.teal === game.score.coral ? null
    : game.score.teal > game.score.coral ? "teal" : "coral";
  showBanner(
    winner ? TEAM_STYLE[winner].name + " WINS " + game.score.teal + "—" + game.score.coral
           : "TIED " + game.score.teal + "—" + game.score.coral,
    winner === "teal" ? "CHAMPION OF THE SHEET" : "PRESS RESTART FOR A REMATCH", 60000);
  updateScoreboard();
}

function restartMatch() {
  game.end = 1;
  game.score = { teal: 0, coral: 0 };
  game.endScores = { teal: [], coral: [] };
  game.hammer = "teal";
  startEnd();
}

// ---- input -------------------------------------------------------------
const keys = {};
addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === "q") game.curl = -1;
  if (e.key.toLowerCase() === "e") game.curl = 1;
  if (e.code === "Space") { e.preventDefault(); beginCharge(); }
});
addEventListener("keyup", e => {
  keys[e.key.toLowerCase()] = false;
  if (e.code === "Space") releaseThrow();
});
canvas.addEventListener("mousemove", e => {
  const r = canvas.getBoundingClientRect();
  game.aimY = (e.clientY - r.top) * SHEET.height / r.height;
});
function playerTurn() { return game.phase === "aim" && currentThrower() === "teal"; }
function beginCharge() {
  if (!playerTurn()) return;
  game.phase = "charge"; game.charge = 0; game.chargeDir = 1;
}
function releaseThrow() {
  if (game.phase !== "charge") return;
  deliver("teal", game.aimY, 250 + game.charge * 260, game.curl, null);
}
const throwBtn = document.getElementById("throwBtn");
throwBtn.addEventListener("mousedown", beginCharge);
throwBtn.addEventListener("mouseup", releaseThrow);
document.getElementById("curlL").addEventListener("click", () => game.curl = -1);
document.getElementById("curlR").addEventListener("click", () => game.curl = 1);
const sweepBtn = document.getElementById("sweepBtn");
sweepBtn.addEventListener("mousedown", () => game.sweeping = true);
sweepBtn.addEventListener("mouseup", () => game.sweeping = false);
document.getElementById("restartBtn").addEventListener("click", restartMatch);

// ---- main loop -----------------------------------------------------------
let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  game.tick++;
  if (game.banner && now > game.bannerUntil && game.phase !== "matchover") hideBanner();

  if (game.phase === "charge") {
    game.charge += game.chargeDir * dt * 0.85;
    if (game.charge >= 1) { game.charge = 1; game.chargeDir = -1; }
    if (game.charge <= 0) { game.charge = 0; game.chargeDir = 1; }
  }
  if (game.phase === "aim" && currentThrower() === "coral") {
    game.aiTimer += dt;
    if (game.aiTimer > 0.9) {
      const shot = chooseAiShot(game.stones, "coral", stonesLeft("coral"), game.hammer === "coral");
      deliver("coral", shot.aimY, shot.weight, shot.curl, shot.sweepFrom);
    }
  }
  if (game.phase === "slide" && !game.frozenScene) {
    const wantSweep = game.active && game.active.team === "teal"
      ? (keys["s"] || game.sweeping)
      : (game.sweepPlan !== null && game.active && game.active.x > game.sweepPlan);
    game.sweepingNow = !!wantSweep;
    if (game.sweepingNow && game.tick % 7 === 0) sweepNoise();
    const { anyMoving, hit } = stepAll(game.stones, dt, game.sweepingNow ? game.active.team : null);
    if (hit && now - game.lastHitAt > 120) { stoneClack(); game.lastHitAt = now; }
    if (!anyMoving) finishThrow();
  }
  draw(now);
  requestAnimationFrame(frame);
}

function draw(now) {
  drawIce(ctx, game.tick);
  drawHouse(ctx, Math.sin(now / 420) * 0.5 + 0.5);
  const counting = scoreEnd(game.stones).counting;
  if ((game.phase === "aim" || game.phase === "charge") && currentThrower() === "teal")
    drawAim(ctx, game.aimY, game.curl, game.phase === "charge" ? game.charge : 0.42);
  if (game.active) drawBrushTrail(ctx, game.active, game.tick, game.sweepingNow);
  for (const s of game.stones) drawStone(ctx, s, counting.includes(s) && game.phase !== "slide");
  if (game.phase === "aim" || game.phase === "charge") {
    drawStone(ctx, makeStone("teal", SHEET.hackX, SHEET.hackY), false);
    drawWeightMeter(ctx, game.phase === "charge" ? game.charge : 0.42);
  }
}

// ---- staged scenes for screenshots (real game state, deterministic) -----
function stageStone(team, x, y, spin) {
  const s = makeStone(team, x, y); s.spin = spin || 0; game.stones.push(s); return s;
}
function stageScene(name) {
  game.endScores = { teal: [1, 0], coral: [0, 1] };
  game.score = { teal: 2, coral: 1 };
  game.end = 3; game.hammer = "teal";
  if (name === "cover") {
    // Mid-delivery in end 3: house contested, teal sweeping a draw in.
    stageStone("coral", 918, 322, 0.6); stageStone("teal", 978, 392, -0.4);
    stageStone("coral", 1012, 318, 1.2); stageStone("teal", 700, 268, 0.2);
    stageStone("coral", 648, 452, -0.9);
    game.thrown = { teal: 3, coral: 3 };
    const active = stageStone("teal", 752, 414, 0.8);
    active.moving = true; active.vx = 150; active.vy = -26; active.curl = 1;
    for (let x = 210; x <= 752; x += 14)
      active.trail.push({ x, y: 360 + Math.sin((x - 210) / 542 * Math.PI * 0.62) * 52 + (x - 210) * 0.02 });
    game.active = active; game.phase = "slide"; game.sweepingNow = true;
    showBanner("", "", 0); hideBanner();
  } else if (name === "aim") {
    stageStone("coral", 932, 348, 0.4); stageStone("teal", 690, 300, -0.3);
    stageStone("coral", 1004, 402, 1.1);
    game.thrown = { teal: 2, coral: 3 };
    game.phase = "charge"; game.charge = 0.14; game.aimY = 322; game.curl = 1;
    hideBanner();
  } else if (name === "scored") {
    stageStone("teal", 946, 354, 0.3); stageStone("teal", 990, 398, -0.7);
    stageStone("coral", 884, 300, 1.4); stageStone("coral", 1052, 428, 0.1);
    stageStone("teal", 664, 262, 0.9); stageStone("coral", 612, 470, -0.2);
    game.thrown = { teal: 6, coral: 6 };
    game.phase = "endbanner";
    showBanner("END 3: TEAL +2", "CORAL TAKES THE HAMMER", 60000);
  } else if (name === "final") {
    game.end = 4;
    game.endScores = { teal: [1, 0, 2, 1], coral: [0, 1, 0, 0] };
    game.score = { teal: 4, coral: 1 };
    stageStone("teal", 952, 366, 0.5); stageStone("coral", 902, 316, -1.1);
    stageStone("teal", 1018, 344, 0.2); stageStone("coral", 724, 438, 0.7);
    game.thrown = { teal: 6, coral: 6 };
    game.phase = "matchover";
    showBanner("TEAL WINS 4—1", "CHAMPION OF THE SHEET", 60000);
  }
  updateScoreboard();
}

const scene = new URLSearchParams(location.search).get("scene");
if (scene) { game.frozenScene = true; stageScene(scene); } else startEnd();
requestAnimationFrame(frame);
