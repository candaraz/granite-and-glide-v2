// render.js — draws the sheet from above: ice, house, stones, brush trail.
"use strict";
const TEAM_STYLE = {
  teal:  { name: "TEAL",  light: "#8ff0e2", mid: "#14a89b", dark: "#07665e" },
  coral: { name: "CORAL", light: "#ffc0a8", mid: "#ef6a3a", dark: "#a03a16" }
};

function drawIce(ctx, tick) {
  const g = ctx.createLinearGradient(0, 0, 0, SHEET.height);
  g.addColorStop(0, "#bfe0f2"); g.addColorStop(0.5, "#e8f4fb"); g.addColorStop(1, "#a9cfe8");
  ctx.fillStyle = g; ctx.fillRect(0, 0, SHEET.width, SHEET.height);
  // Pebble texture: deterministic speckle so every render matches.
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 900; i++) {
    const x = (i * 137.5) % SHEET.width, y = (i * 89.3) % SHEET.height;
    ctx.fillRect(x, y, 2.4, 1.4);
  }
  ctx.fillStyle = "rgba(90,140,180,0.20)";
  for (let i = 0; i < 500; i++) {
    const x = (i * 211.7 + 40) % SHEET.width, y = (i * 61.9 + 17) % SHEET.height;
    ctx.fillRect(x, y, 2, 1.2);
  }
  // Arena boards top and bottom with sponsor-style stripes.
  for (const y of [0, SHEET.height - 54]) {
    ctx.fillStyle = "#0d2c4c"; ctx.fillRect(0, y, SHEET.width, 54);
    ctx.fillStyle = "#ffb340"; ctx.fillRect(0, y === 0 ? 50 : y, SHEET.width, 4);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "900 24px Verdana"; ctx.textAlign = "center";
    for (let x = 170; x < SHEET.width; x += 340)
      ctx.fillText("GRANITE & GLIDE", x, y + 36);
  }
  // Sheet lines: centre, hog line, tee line, back line, hack.
  ctx.strokeStyle = "rgba(30,90,150,0.55)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(60, SHEET.houseY); ctx.lineTo(1220, SHEET.houseY); ctx.stroke();
  ctx.strokeStyle = "#d33a2c"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(SHEET.hogX, SHEET.sideTop); ctx.lineTo(SHEET.hogX, SHEET.sideBottom); ctx.stroke();
  ctx.strokeStyle = "rgba(30,90,150,0.8)"; ctx.lineWidth = 4;
  for (const x of [SHEET.houseX, SHEET.backX]) {
    ctx.beginPath(); ctx.moveTo(x, SHEET.sideTop); ctx.lineTo(x, SHEET.sideBottom); ctx.stroke();
  }
  ctx.fillStyle = "#33475e";
  ctx.fillRect(SHEET.hackX - 26, SHEET.houseY - 8, 52, 16);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 17px Verdana"; ctx.textAlign = "center";
  ctx.fillText("HOG LINE", SHEET.hogX, SHEET.sideTop - 14);
}

function drawHouse(ctx, pulse) {
  const rings = [
    [SHEET.houseR, "#1c5fa8"], [SHEET.houseR * 0.66, "#ffffff"],
    [SHEET.houseR * 0.4, "#d33a2c"], [SHEET.houseR * 0.16, "#ffffff"]
  ];
  ctx.save();
  ctx.shadowColor = "rgba(20,60,110,0.45)"; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
  for (const [r, color] of rings) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(10,40,80,0.35)"; ctx.lineWidth = 2;
  for (const [r] of rings) {
    ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, Math.PI * 2); ctx.stroke();
  }
  // The button, pulsing so the target reads at a glance.
  ctx.fillStyle = "#123a5e";
  ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, 9 + pulse * 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, 3.5, 0, Math.PI * 2); ctx.fill();
}

function drawStone(ctx, s, highlighted) {
  if (s.out) return;
  const st = TEAM_STYLE[s.team];
  ctx.save();
  ctx.fillStyle = "rgba(15,45,80,0.35)";
  ctx.beginPath(); ctx.ellipse(s.x + 5, s.y + 9, SHEET.stoneR, SHEET.stoneR * 0.82, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(s.x - 9, s.y - 11, 4, s.x, s.y, SHEET.stoneR + 4);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.45, "#c9d6e2"); g.addColorStop(1, "#5d7186");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(s.x, s.y, SHEET.stoneR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(20,40,70,0.55)"; ctx.lineWidth = 2; ctx.stroke();
  const hg = ctx.createRadialGradient(s.x - 6, s.y - 8, 2, s.x, s.y, SHEET.stoneR * 0.72);
  hg.addColorStop(0, st.light); hg.addColorStop(0.6, st.mid); hg.addColorStop(1, st.dark);
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(s.x, s.y, SHEET.stoneR * 0.7, 0, Math.PI * 2); ctx.fill();
  // Handle, turned by the stone's spin so curl is visible.
  ctx.translate(s.x, s.y); ctx.rotate(s.spin || 0);
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath(); ctx.roundRect(-15, -4.5, 30, 9, 4.5); ctx.fill();
  ctx.fillStyle = st.dark;
  ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (highlighted) {
    ctx.strokeStyle = "#ffb340"; ctx.lineWidth = 4; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(s.x, s.y, SHEET.stoneR + 8, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

// The brush trail: a bright swept lane behind the stone plus two brooms
// working the ice in front of it, with frost spray.
function drawBrushTrail(ctx, stone, tick, sweeping) {
  if (!stone || stone.trail.length < 2) return;
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const [w, style] of [[44, "rgba(255,255,255,0.30)"], [26, "rgba(255,255,255,0.45)"], [12, "rgba(190,235,255,0.75)"]]) {
    ctx.strokeStyle = style; ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(stone.trail[0].x, stone.trail[0].y);
    for (const p of stone.trail) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  if (sweeping && stone.moving) {
    const sp = Math.max(speedOf(stone), 1);
    const fx = stone.vx / sp, fy = stone.vy / sp;
    for (const side of [-1, 1]) {
      const wiggle = Math.sin(tick * 0.55 + side) * 13;
      const bx = stone.x + fx * 58 - fy * side * 30 + fx * wiggle * 0.3;
      const by = stone.y + fy * 58 + fx * side * 30 + fy * wiggle * 0.3;
      ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(fy, fx) + side * 0.5 + wiggle * 0.012);
      ctx.fillStyle = "#8a5a2b"; ctx.fillRect(-4, -52, 8, 52);
      ctx.fillStyle = side < 0 ? "#14a89b" : "#ef6a3a";
      ctx.beginPath(); ctx.roundRect(-26, -6, 52, 17, 6); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      for (let i = -22; i <= 22; i += 6) ctx.fillRect(i, 9, 3.4, 11);
      ctx.restore();
    }
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.font = "900 30px Verdana"; ctx.textAlign = "center";
    ctx.shadowColor = "rgba(10,50,90,0.8)"; ctx.shadowBlur = 8;
    ctx.fillText("SWEEP! SWEEP!", stone.x, stone.y - 74);
    ctx.shadowBlur = 0;
    for (let i = 0; i < 26; i++) {
      const a = (i * 2.399) + tick * 0.2, r = 34 + (i % 5) * 9;
      ctx.fillRect(stone.x + Math.cos(a) * r, stone.y + Math.sin(a) * r * 0.7, 3, 3);
    }
  }
  ctx.restore();
}

function drawAim(ctx, aimY, curl, charge) {
  const sim = simulateShot([], "teal", aimY, 250 + charge * 260, curl, null);
  ctx.save();
  ctx.strokeStyle = "rgba(18,58,94,0.75)"; ctx.lineWidth = 4; ctx.setLineDash([13, 11]);
  ctx.beginPath(); ctx.moveTo(SHEET.hackX, SHEET.hackY);
  // Re-run the preview path for the dotted predicted line.
  const ghost = makeStone("teal", SHEET.hackX, SHEET.hackY);
  launchStone(ghost, aimY, 250 + charge * 260, curl);
  const path = [ghost];
  for (let t = 0; t < 14; t += 1 / 60) {
    stepAll(path, 1 / 60, null);
    ctx.lineTo(ghost.x, ghost.y);
    if (!ghost.moving) break;
  }
  ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = "#d33a2c"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(ghost.x, ghost.y, SHEET.stoneR + 4, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#123a5e"; ctx.font = "900 19px Verdana"; ctx.textAlign = "center";
  const label = charge < 0.12 ? "GUARD" : charge < 0.34 ? "DRAW" : charge < 0.58 ? "FIRM" : "TAKE-OUT";
  ctx.fillText(label + (curl < 0 ? "  \u21BA" : "  \u21BB"), ghost.x, ghost.y - 44);
  ctx.restore();
  return sim;
}

function drawWeightMeter(ctx, charge) {
  const x = 22, y = 196, w = 30, h = 372;
  ctx.save();
  ctx.fillStyle = "rgba(8,30,54,0.92)";
  ctx.beginPath(); ctx.roundRect(x - 10, y - 52, w + 82, h + 84, 14); ctx.fill();
  ctx.strokeStyle = "#ffb340"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.font = "900 17px Verdana"; ctx.textAlign = "center";
  ctx.fillText("WEIGHT", x + w / 2, y - 26);
  const zones = [[0, "#7fd4c1", "GUARD"], [0.12, "#2bb3a3", "DRAW"], [0.34, "#ffb340", "FIRM"], [0.58, "#ef6a3a", "TAKE-OUT"]];
  for (let i = 0; i < zones.length; i++) {
    const [from, color, name] = zones[i];
    const to = i + 1 < zones.length ? zones[i + 1][0] : 1;
    ctx.fillStyle = color;
    ctx.fillRect(x, y + h * (1 - to), w, h * (to - from) - 2);
    ctx.fillStyle = "#ffffff"; ctx.font = "800 11px Verdana"; ctx.textAlign = "left";
    ctx.fillText(name, x + w + 6, y + h * (1 - (from + to) / 2) + 4);
  }
  const cy = y + h * (1 - charge);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.moveTo(x - 8, cy); ctx.lineTo(x + w + 8, cy - 9); ctx.lineTo(x + w + 8, cy + 9); ctx.closePath(); ctx.fill();
  ctx.restore();
}
