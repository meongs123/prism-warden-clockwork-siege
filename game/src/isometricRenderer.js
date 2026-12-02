// isometricRenderer.js — PRISM WARDEN: CLOCKWORK SIEGE
// Renders the 2.5D angled-isometric arena diorama. Every figure is a baked
// HD sprite (spriteDefs.js + spriteBaker.js, classic scripts loaded before
// this file): the renderer draws each with one drawImage per frame — no
// per-frame part drawing, no plain geometric figures anywhere. Clockwork
// enemies carry a spinning gear on top (drawEnemyGear, same game time for
// every gear so the whole arena stays in sync). The Warden Core and the
// dry trees are baked sprites too; shots and kill bursts are baked
// particles ('spark' / 'ember'). The arena floor stays procedural (an
// offscreen texture + vector inlay, not a figure).
// WORLD COORDS (contract with gameLoop): arena is 800x800 logical units,
// origin top-left, warden crystal at (400,400). Entities share this space:
// player.x/y, enemies[].x/y, shots[].x/y, particles[].x/y.
// API: window.PrismRender = { draw(ctx, S, view) }, view = { w, h }.
// Iso ~40 deg: sx = cx + (wx-wy)*0.72, sy = top + (wx+wy)*0.36 (centred).
const ARENA = 800, CENTRE = 400, ISO_X = 0.72, ISO_Y = 0.36;
let cachedFloorTexture = null, cachedFloorKey = '';

/** Bake the sprite set once (the baker caches the map itself); null when
 * the baker scripts did not load, so the game can still paint markers. */
let spriteMap = null, spriteBakeTried = false;
function bakedSprites() {
  if (spriteMap) return spriteMap;
  if (spriteBakeTried || !window.PrismSprites) return null;
  spriteBakeTried = true;
  try { spriteMap = window.PrismSprites.bakeSprites(); } catch { spriteMap = null; }
  return spriteMap;
}

/** Draw one baked sprite; false when the baker is unavailable (caller then
 * paints the last-resort marker). A sprite draw must never break a frame. */
function drawSpriteSafe(ctx, name, x, y, scale, opts) {
  const api = window.PrismSprites;
  if (!api || !bakedSprites()) return false;
  try { api.drawSprite(ctx, name, x, y, scale, opts); return true; }
  catch { return false; }
}

/** Last-resort marker if the baker failed to load: a plain coloured disc
 * so the game stays playable. Never used in the shipped game — the baker
 * scripts are local and load before this file. */
function drawFallbackMarker(ctx, x, y, radius, color) {
  ctx.fillStyle = color || '#ffffff';
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 3; ctx.stroke();
}

/** Draw scale per kind (1 = 128px on screen). Tuned so figures read at
 * 768x480 — and at 300px cover width: boss 1.35, swarm 0.45, player 0.74
 * (cover scale ~1.35x on Warden & Overlord, v2.1). */
const ENEMY_SCALE = { ironclad: 0.55, spitter: 0.5, swarm: 0.45, dasher: 0.5, shielder: 0.55, sniper: 0.5, bomber: 0.5 };
const PLAYER_SCALE = 0.74, BOSS_SCALE = 1.35, WARDEN_SCALE = 0.9;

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

/** Dry trees outside the arena diamond, in screen space (the view is a
 * fixed 1280x720): left verge, bottom-left and bottom-right dark zones,
 * clear of the HUD, the counters panel and the Warden bar. */
const TREES = [{ x: 60, y: 380, s: 0.6 }, { x: 150, y: 640, s: 0.7 }, { x: 1130, y: 640, s: 0.7 }];
function drawTrees(ctx, S) {
  const api = window.PrismSprites;
  if (!api || !bakedSprites()) return;
  // Sway by hand instead of drawTreeSway: that helper forces shadow:true,
  // and the shadow is drawn 52*scale below the anchor — correct for a
  // 'center' anchor, but detached below the ground for a 'feet' anchor.
  // The tree def already paints its own root shadow, so no extra shadow.
  const lean = Math.sin(S.time || 0) * 0.05;
  for (const t of TREES) {
    try { api.drawSprite(ctx, 'tree', t.x, t.y, t.s, { anchor: 'feet', face: lean, shadow: false }); } catch { /* trees never break the frame */ }
  }
}

function drawWardenCore(ctx, S, view) {
  const p = projectIso(CENTRE, CENTRE, view);
  // Feet planted on the plinth (p.y + 6), gentle breathing pulse. The baked
  // sprite carries its own plinth, brass ring and ground shadow; its HP
  // colour-coding is gone — the HUD Warden bar and the light flare show
  // the crystal's health now, the bake is static.
  const pulse = 1 + Math.sin((S.time || 0) * 3) * 0.02;
  if (!drawSpriteSafe(ctx, 'wardenCore', p.x, p.y + 6, WARDEN_SCALE * pulse, { anchor: 'feet' })) {
    drawFallbackMarker(ctx, p.x, p.y - 40, 24, '#7fe7ff');
  }
}

function drawPlayerWarden(ctx, S, view) {
  const player = S.player; if (!player) return;
  const p = projectIsoRaised(player.x, player.y, 48 * PLAYER_SCALE, view), base = projectIso(player.x, player.y, view);
  // Overdrive Aura: while S.overdriveT > 0 the Warden burns gold — a
  // pulsing glow plus a rotating dashed ring on the ground, drawn under
  // the sprite so the figure stands inside it. Visual only, no scoring.
  if ((S.overdriveT || 0) > 0) {
    const pulse = 0.5 + Math.sin((S.time || 0) * 8) * 0.2;
    const glow = ctx.createRadialGradient(base.x, base.y, 6, base.x, base.y, 78);
    glow.addColorStop(0, `rgba(255, 176, 32, ${0.4 * pulse + 0.15})`);
    glow.addColorStop(1, 'rgba(255, 176, 32, 0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = glow;
    ctx.fillRect(base.x - 78, base.y - 78, 156, 156);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = `rgba(255, 210, 122, ${0.85 * pulse + 0.15})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = -(S.time || 0) * 40;
    ctx.beginPath(); ctx.ellipse(base.x, base.y, 95, 48, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  // Face the aim: the baked warden faces +x, so mirror it when aiming left.
  // (The player has no gear, so flipping never unseats anything.)
  const flip = (S.aimX || 0) < player.x;
  if (!drawSpriteSafe(ctx, 'player', p.x, p.y, PLAYER_SCALE, { anchor: 'center', shadow: true, flip })) {
    drawFallbackMarker(ctx, p.x, p.y, 20, '#7fe7ff');
  }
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
  const api = window.PrismSprites;
  const gears = api && api.GEAR_ANCHORS ? api.GEAR_ANCHORS : null;
  for (const enemy of list) {
    const clamped = clampToArena(enemy.x, enemy.y);
    const scale = ENEMY_SCALE[enemy.kind] || 0.5;
    // Raised 48*scale so the baked feet (≈ y+48) sit on the ground.
    const p = projectIsoRaised(clamped.x, clamped.y, 48 * scale, view);
    // Sprites face +x and never flip: the gear anchor is baked in the same
    // frame, so flipping the sprite would unseat its gear.
    if (!drawSpriteSafe(ctx, enemy.kind, p.x, p.y, scale, { anchor: 'center', shadow: true })) {
      drawFallbackMarker(ctx, p.x, p.y, 20, enemy.color || '#ffffff');
    } else if (gears && gears[enemy.kind]) {
      // Spinning clockwork gear on top, same game time for every gear.
      try { api.drawEnemyGear(ctx, enemy.kind, p.x, p.y, scale, S.time || 0); } catch { /* a gear must never break the frame */ }
    }
    drawThinEnemyHpBar(ctx, p.x, p.y, 58 * scale, enemy.hp, enemy.maxHp);
  }
  const boss = S.boss; if (!boss) return;
  const bc = clampToArena(boss.x, boss.y);
  const p = projectIsoRaised(bc.x, bc.y, 48 * BOSS_SCALE, view);
  if (!drawSpriteSafe(ctx, 'boss', p.x, p.y, BOSS_SCALE, { anchor: 'center', shadow: true })) {
    drawFallbackMarker(ctx, p.x, p.y, 46, '#ff2e63');
  } else if (gears && gears.boss) {
    try { api.drawEnemyGear(ctx, 'boss', p.x, p.y, BOSS_SCALE, S.time || 0); } catch { /* a gear must never break the frame */ }
  }
  drawThinEnemyHpBar(ctx, p.x, p.y, 58 * BOSS_SCALE, boss.hp, boss.maxHp);
}

function drawShotsParticlesFloaters(ctx, S, view) {
  const api = window.PrismSprites;
  for (const shot of S.shots || []) {
    const p = projectIsoRaised(shot.x, shot.y, 14, view);
    // Baked particles: player shots spark pale, enemy shots burn ember —
    // the kind (not a tint) carries the side, the colours are in the defs.
    if (api && bakedSprites()) {
      try { api.drawParticle(ctx, shot.from === 'enemy' ? 'ember' : 'spark', p.x, p.y, 4); } catch { /* trail below still shows */ }
    } else {
      ctx.fillStyle = shot.from === 'enemy' ? '#ff5a8a' : '#ffe27a';
      ctx.beginPath(); ctx.arc(p.x, p.y, shot.from === 'enemy' ? 5 : 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,226,122,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (shot.vx || 0) * 0.03, p.y - (shot.vy || 0) * 0.03); ctx.stroke();
  }
  for (const particle of S.particles || []) {
    const p = projectIsoRaised(particle.x, particle.y, particle.z || 10, view);
    const alpha = Math.max(0, Math.min(1, typeof particle.life === 'number' ? particle.life : 1));
    // Bomber blasts burn ember-orange; everything else sparks.
    if (api && bakedSprites()) {
      try { api.drawParticle(ctx, particle.color === '#ff7b00' ? 'ember' : 'spark', p.x, p.y, particle.size || 3, null, alpha); } catch { /* skip */ }
    } else {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.color || '#ffd27a';
      ctx.beginPath(); ctx.arc(p.x, p.y, particle.size || 3, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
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
  drawTrees(ctx, state);
  drawWardenCore(ctx, state, safeView);
  drawEnemiesAndBoss(ctx, state, safeView);
  drawPlayerWarden(ctx, state, safeView);
  drawShotsParticlesFloaters(ctx, state, safeView);
  drawHazardGroundTint(ctx, state, safeView);
}

window.PrismRender = { draw: drawPrismRender, projectIso };
