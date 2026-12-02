// isometricRenderer.js — PRISM WARDEN: CLOCKWORK SIEGE
// Renders the 2.5D angled-isometric arena diorama. All art is procedural
// (offscreen canvas texture + vector shapes). No external assets.
// WORLD COORDS (contract with gameLoop): arena is 800x800 logical units,
// origin top-left, warden crystal at (400,400). Entities share this space:
// player.x/y, enemies[].x/y, shots[].x/y, particles[].x/y.
// API: window.PrismRender = { draw(ctx, S, view) }, view = { w, h }.
// Iso ~40 deg: sx = cx + (wx-wy)*0.72, sy = top + (wx+wy)*0.36 (centred).
const ARENA = 800, CENTRE = 400, ISO_X = 0.72, ISO_Y = 0.36;
let cachedFloorTexture = null, cachedFloorKey = '';

function projectIso(wx, wy, view) {
  return { x: view.w / 2 + (wx - CENTRE - (wy - CENTRE)) * ISO_X,
           y: view.h * 0.24 + (wx - CENTRE + (wy - CENTRE)) * ISO_Y };
}
function projectIsoRaised(wx, wy, heightPx, view) {
  const p = projectIso(wx, wy, view); return { x: p.x, y: p.y - heightPx };
}
function arenaDiamondCorners(view) {
  return [projectIso(0, 0, view), projectIso(ARENA, 0, view),
          projectIso(ARENA, ARENA, view), projectIso(0, ARENA, view)];
}
function traceDiamondPath(ctx, corners) {
  ctx.beginPath(); ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath();
}

// Fixed-seed RNG (mulberry32) so the floor speckle is identical on every
// load — the same URL must always render the same screenshot.
function seededSpeckleRng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildProceduralFloorTexture() {
  // Engraved stone/metal tiles: 512x512 offscreen canvas, sampled as a
  // repeating pattern inside the arena diamond. Rivets + rune circles.
  const size = 512, tile = 64, c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#2a2f3d'; g.fillRect(0, 0, size, size);
  for (let ty = 0; ty < size / tile; ty++) {
    for (let tx = 0; tx < size / tile; tx++) {
      g.fillStyle = (tx + ty) % 2 === 0 ? '#323848' : '#2c3140';
      g.fillRect(tx * tile, ty * tile, tile, tile);
      g.strokeStyle = 'rgba(150,170,210,0.16)'; g.lineWidth = 2;
      g.strokeRect(tx * tile + 4, ty * tile + 4, tile - 8, tile - 8);
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
      g.strokeRect(tx * tile + 8, ty * tile + 8, tile - 16, tile - 16);
      g.fillStyle = 'rgba(200,220,255,0.22)';
      for (const [rx, ry] of [[10, 10], [tile - 10, 10], [10, tile - 10], [tile - 10, tile - 10]]) {
        g.beginPath(); g.arc(tx * tile + rx, ty * tile + ry, 2.5, 0, Math.PI * 2); g.fill();
      }
      g.strokeStyle = 'rgba(140,190,255,0.13)';
      g.beginPath(); g.arc(tx * tile + tile / 2, ty * tile + tile / 2, 11, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(tx * tile + tile / 2, ty * tile + tile / 2, 5, 0, Math.PI * 2); g.stroke();
    }
  }
  const speckle = seededSpeckleRng(20261202);
  for (let i = 0; i < 900; i++) { // speckle wear so the floor never looks flat
    g.fillStyle = speckle() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    g.fillRect(speckle() * size, speckle() * size, 2, 2);
  }
  return c;
}

function drawTexturedArenaFloor(ctx, S, view) {
  if (!cachedFloorTexture || cachedFloorKey !== `${view.w}x${view.h}`) {
    cachedFloorTexture = buildProceduralFloorTexture(); cachedFloorKey = `${view.w}x${view.h}`;
  }
  const corners = arenaDiamondCorners(view), centre = projectIso(CENTRE, CENTRE, view);
  ctx.save(); traceDiamondPath(ctx, corners); ctx.clip();
  ctx.fillStyle = ctx.createPattern(cachedFloorTexture, 'repeat');
  ctx.fillRect(0, 0, view.w, view.h);
  // Brass inlay rings around the warden plinth (the Graze Ring lives on the
  // player instead — see drawPlayerWarden — so the two are never confused).
  ctx.strokeStyle = 'rgba(212,175,105,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(centre.x, centre.y, 118, 42, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(212,175,105,0.25)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(centre.x, centre.y, 150, 54, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // Raised plinth edge under the diamond.
  ctx.strokeStyle = '#14161d'; ctx.lineWidth = 10; traceDiamondPath(ctx, corners); ctx.stroke();
  ctx.strokeStyle = 'rgba(212,175,105,0.4)'; ctx.lineWidth = 2; traceDiamondPath(ctx, corners); ctx.stroke();
}

function drawDirectionalDropShadow(ctx, x, y, rx, ry, strength) {
  // Light comes from upper-right, so shadows fall lower-left.
  ctx.save(); ctx.fillStyle = `rgba(0,0,0,${strength})`;
  ctx.beginPath(); ctx.ellipse(x - rx * 0.5, y + ry * 0.7, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

function drawWardenCrystal(ctx, S, view) {
  const p = projectIso(CENTRE, CENTRE, view);
  const hpRatio = S.warden ? Math.max(0, S.warden.hp / Math.max(1, S.warden.maxHp)) : 1;
  const pulse = 1 + Math.sin((S.time || 0) * 3) * 0.04, crystalH = 92 * pulse;
  const coreColour = hpRatio > 0.5 ? '#ffd27a' : hpRatio > 0.25 ? '#ff9a4d' : '#ff5a4d';
  const facetColour = hpRatio > 0.5 ? '#7fe7ff' : '#b8e6ff';
  drawDirectionalDropShadow(ctx, p.x, p.y, 46, 14, 0.5);
  ctx.fillStyle = '#3a3f4d';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 52, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a5064';
  ctx.beginPath(); ctx.ellipse(p.x, p.y - 4, 46, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(p.x, p.y - 10);
  ctx.beginPath(); ctx.moveTo(0, -crystalH); ctx.lineTo(30, -crystalH * 0.35); ctx.lineTo(18, 0);
  ctx.lineTo(-18, 0); ctx.lineTo(-30, -crystalH * 0.35); ctx.closePath();
  const grad = ctx.createLinearGradient(0, -crystalH, 0, 0);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.45, facetColour); grad.addColorStop(1, coreColour);
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -crystalH); ctx.lineTo(0, 0); ctx.stroke();
  ctx.fillStyle = coreColour;
  ctx.beginPath(); ctx.arc(0, -crystalH * 0.42, 7 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPlayerWarden(ctx, S, view) {
  const player = S.player; if (!player) return;
  const p = projectIsoRaised(player.x, player.y, 26, view), base = projectIso(player.x, player.y, view);
  drawDirectionalDropShadow(ctx, base.x, base.y, 20, 7, 0.45);
  // Clockwork warden: brass ring body, cyan visor, spinning winding key.
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = '#c9a24b'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6e5320'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#1b2b3a'; ctx.beginPath(); ctx.arc(0, -2, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7fe7ff'; ctx.beginPath(); ctx.arc(0, -2, 6, 0, Math.PI * 2); ctx.fill();
  ctx.rotate((S.time || 0) * 4); ctx.strokeStyle = '#e8c96a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, -30); ctx.stroke();
  ctx.beginPath(); ctx.arc(-5, -32, 4, 0, Math.PI * 2); ctx.arc(5, -32, 4, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  if (typeof player.hp === 'number') { // tiny HP pips under the warden
    ctx.fillStyle = '#ff6b6b';
    for (let i = 0; i < Math.max(0, Math.ceil(player.hp)); i++) ctx.fillRect(base.x - 14 + i * 9, base.y + 12, 7, 3);
  }
  // Graze Ring: kills inside this ring (110 world units around the PLAYER)
  // score double. Dashed cyan ellipse, 110 units projected to iso.
  ctx.save();
  ctx.strokeStyle = 'rgba(46,230,214,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.ellipse(base.x, base.y, 79, 40, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]); ctx.restore();
}

function drawEnemySilhouette(ctx, kind, radius, time) {
  // Every kind: distinct silhouette + colour, readable without labels.
  // A heavy near-black outline (OUTLINE) rims each silhouette so it still
  // reads as a solid shape when the frame is shrunk (contact sheet /
  // 768x480 / 300px cover test) — the flat fills alone washed into the
  // arena floor at small sizes.
  const OUTLINE = '#0b0d12';
  ctx.save();
  if (kind === 'ironclad') { // heavy grey riveted square
    ctx.fillStyle = '#8d99ae'; ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4.5; ctx.strokeRect(-radius, -radius, radius * 2, radius * 2);
    ctx.fillStyle = '#ff5a4d'; ctx.fillRect(-5, -5, 10, 10);
  } else if (kind === 'spitter') { // magenta triangle, spits from the tip
    ctx.fillStyle = '#e26ee5';
    ctx.beginPath(); ctx.moveTo(0, -radius - 6); ctx.lineTo(radius, radius); ctx.lineTo(-radius, radius); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#2b0a2e'; ctx.beginPath(); ctx.arc(0, 2, 6, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'swarm') { // three small amber orbs
    ctx.fillStyle = '#ffb020';
    for (const [ox, oy] of [[-9, 4], [9, 4], [0, -9]]) {
      ctx.beginPath(); ctx.arc(ox, oy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.5; ctx.stroke();
    }
    ctx.fillStyle = '#201400'; ctx.beginPath(); ctx.arc(0, -9, 3, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'dasher') { // slim cyan dart
    ctx.fillStyle = '#2ee6d6';
    ctx.beginPath(); ctx.moveTo(0, -radius - 8); ctx.lineTo(radius * 0.55, radius); ctx.lineTo(0, radius * 0.45); ctx.lineTo(-radius * 0.55, radius); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4; ctx.stroke();
  } else if (kind === 'shielder') { // violet hexagon + bright shield arc
    ctx.fillStyle = '#8b7bff'; ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i - Math.PI / 2; const px = Math.cos(a) * radius, py = Math.sin(a) * radius; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = '#c9f2ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, radius + 5, -Math.PI * 0.8, Math.PI * 0.2); ctx.stroke();
  } else if (kind === 'sniper') { // long thin green needle + red scope eye
    ctx.fillStyle = '#7ee081'; ctx.fillRect(-3, -radius - 10, 6, radius * 2 + 20);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.5; ctx.strokeRect(-3, -radius - 10, 6, radius * 2 + 20);
    ctx.fillStyle = '#1d4d1f'; ctx.beginPath(); ctx.arc(0, -radius - 12, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff2e63'; ctx.beginPath(); ctx.arc(0, -radius - 12, 2, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'bomber') { // round red bomb + sparking fuse
    ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -radius); ctx.quadraticCurveTo(8, -radius - 10, 14, -radius - 6); ctx.stroke();
    ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(14, -radius - 6, Math.max(1.5, 2 + Math.sin(time * 18) * 1.5), 0, Math.PI * 2); ctx.fill();
  } else { // unknown kind: plain white circle, never invisible
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4; ctx.stroke();
  }
  ctx.restore();
}

function drawThinEnemyHpBar(ctx, x, y, radius, hp, maxHp) {
  if (typeof hp !== 'number' || typeof maxHp !== 'number' || maxHp <= 0) return;
  const ratio = Math.max(0, hp / maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 16, y - radius - 12, 32, 4);
  ctx.fillStyle = ratio > 0.5 ? '#7ee081' : '#ffb020'; ctx.fillRect(x - 16, y - radius - 12, 32 * ratio, 4);
}

// Clamp a world position inside the visible arena diamond. Spawn data lives
// in screen-ish coords (up to 1190x660) while the renderer maps the 800x800
// world square, so unclamped raiders project into the dark space outside the
// diamond (or above the canvas). The x+y floor keeps raised sprites (18px
// lift + ~20px body + HP bar) fully on-screen. Render-only: spawn logic
// and hit detection keep the original coordinates.
const ARENA_MIN_SUM = 640;
function clampToArena(x, y) {
  const cx = Math.max(0, Math.min(ARENA, x));
  let cy = Math.max(0, Math.min(ARENA, y));
  if (cx + cy < ARENA_MIN_SUM) cy = Math.min(ARENA, ARENA_MIN_SUM - cx);
  return { x: cx, y: cy };
}

function drawEnemiesAndBoss(ctx, S, view) {
  const list = (S.enemies || []).slice();
  list.sort((a, b) => (a.x + a.y) - (b.x + b.y)); // painter's order: far first
  for (const enemy of list) {
    const clamped = clampToArena(enemy.x, enemy.y);
    const radius = enemy.kind === 'swarm' ? 14 : 20;
    const p = projectIsoRaised(clamped.x, clamped.y, 18, view), base = projectIso(clamped.x, clamped.y, view);
    drawDirectionalDropShadow(ctx, base.x, base.y, radius, radius * 0.35, 0.45);
    ctx.save(); ctx.translate(p.x, p.y); drawEnemySilhouette(ctx, enemy.kind, radius, S.time || 0); ctx.restore();
    drawThinEnemyHpBar(ctx, p.x, p.y, radius, enemy.hp, enemy.maxHp);
  }
  const boss = S.boss; if (!boss) return;
  const bc = clampToArena(boss.x, boss.y);
  const radius = 46, p = projectIsoRaised(bc.x, bc.y, 40, view), base = projectIso(bc.x, bc.y, view);
  drawDirectionalDropShadow(ctx, base.x, base.y, radius + 10, 16, 0.6);
  // Giant clockwork boss: dark brass body, glowing core, gold eyes.
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = '#5a4632'; ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d4af69'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#2b2118'; ctx.beginPath(); ctx.arc(0, 0, radius - 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff2e63'; ctx.beginPath(); ctx.arc(0, 0, 14 * (1 + Math.sin((S.time || 0) * 5) * 0.15), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(-18, -16, 5, 0, Math.PI * 2); ctx.arc(18, -16, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawThinEnemyHpBar(ctx, p.x, p.y, radius, boss.hp, boss.maxHp);
}

function drawShotsParticlesFloaters(ctx, S, view) {
  for (const shot of S.shots || []) {
    const p = projectIsoRaised(shot.x, shot.y, 14, view);
    ctx.fillStyle = shot.from === 'enemy' ? '#ff5a8a' : '#ffe27a';
    ctx.beginPath(); ctx.arc(p.x, p.y, shot.from === 'enemy' ? 5 : 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,122,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (shot.vx || 0) * 0.03, p.y - (shot.vy || 0) * 0.03); ctx.stroke();
  }
  for (const particle of S.particles || []) {
    const p = projectIsoRaised(particle.x, particle.y, particle.z || 10, view);
    ctx.globalAlpha = Math.max(0, Math.min(1, typeof particle.life === 'number' ? particle.life : 1));
    ctx.fillStyle = particle.color || '#ffd27a';
    ctx.beginPath(); ctx.arc(p.x, p.y, particle.size || 3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'center'; ctx.font = 'bold 15px monospace';
  for (const floater of S.floaters || []) { // floating damage/bonus numbers
    const age = floater.t || 0, p = projectIsoRaised(floater.x, floater.y, 34 + age * 26, view);
    ctx.globalAlpha = Math.max(0, 1 - age / 1.1);
    ctx.fillStyle = floater.color || '#ffe27a'; ctx.fillText(String(floater.text), p.x, p.y); ctx.globalAlpha = 1;
  }
}

function drawHazardGroundTint(ctx, S, view) {
  const hazard = S.hazard; if (!hazard) return;
  const centre = projectIso(CENTRE, CENTRE, view);
  ctx.save();
  if (hazard.kind === 'storm') {
    if (hazard.telegraphT > 0) { // dashed strike circle while lightning winds up
      const tc = clampToArena(hazard.strikeX, hazard.strikeY);
      const tp = projectIso(tc.x, tc.y, view);
      ctx.strokeStyle = 'rgba(191,227,255,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.ellipse(tp.x, tp.y, 58, 29, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(191,227,255,0.10)';
      ctx.beginPath(); ctx.ellipse(tp.x, tp.y, 58, 29, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = `rgba(180,210,255,${Math.max(0, Math.sin((S.time || 0) * 9)) * 0.14})`;
    ctx.fillRect(0, 0, view.w, view.h);
  } else if (hazard.kind === 'surge') {
    const grad = ctx.createRadialGradient(centre.x, centre.y, 40, centre.x, centre.y, 320);
    grad.addColorStop(0, 'rgba(255,120,60,0.18)'); grad.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, view.w, view.h);
  } else if (hazard.kind === 'spin') {
    ctx.strokeStyle = 'rgba(120,230,255,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([6, 10]);
    ctx.beginPath(); ctx.ellipse(centre.x, centre.y, 210, 76, (S.time || 0) * 0.4, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawPrismRender(ctx, S, view) {
  const safeView = view && view.w && view.h ? view : { w: ctx.canvas.width, h: ctx.canvas.height };
  const state = S || {};
  const backdrop = ctx.createRadialGradient(safeView.w / 2, safeView.h / 2, 60, safeView.w / 2, safeView.h / 2, Math.max(safeView.w, safeView.h) * 0.75);
  backdrop.addColorStop(0, '#232838'); backdrop.addColorStop(1, '#07080d');
  ctx.fillStyle = backdrop; ctx.fillRect(0, 0, safeView.w, safeView.h);
  drawTexturedArenaFloor(ctx, state, safeView);
  drawWardenCrystal(ctx, state, safeView);
  drawEnemiesAndBoss(ctx, state, safeView);
  drawPlayerWarden(ctx, state, safeView);
  drawShotsParticlesFloaters(ctx, state, safeView);
  drawHazardGroundTint(ctx, state, safeView);
}

window.PrismRender = { draw: drawPrismRender, projectIso };
