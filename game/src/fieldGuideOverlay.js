// fieldGuideOverlay.js — PRISM WARDEN: CLOCKWORK SIEGE
// Cabinet Field Guide: a parchment/blueprint arcade-cabinet reference card.
// Lists all 7 enemy kinds with their counter, plus the Graze Ring
// risk-reward rules. Shown during attract mode and whenever the player
// presses H (gameLoop sets S.showGuide = true). Drawn over the game.
// API: window.PrismGuide = { draw(ctx, S) }
// Draws only when S.showGuide === true OR S.mode === 'attract'.
// Everything is canvas vector art — no images, no external assets.

// Fallback rows, identical to counterMatrix.js — used only when the game
// module has not published window.COUNTER_TABLE yet.
const GUIDE_ENEMIES_FALLBACK = [
  { kind: 'ironclad', name: 'IRONCLAD', color: '#8d99ae', shape: 'square', trait: 'Heavy armoured shell. Slow, hits hard.', counter: 'DASH — dash through it to shatter its armour.' },
  { kind: 'spitter', name: 'SPITTER', color: '#e26ee5', shape: 'triangle', trait: 'Spits arcing shots from range.', counter: 'PARRY — reflect its spit back at it.' },
  { kind: 'swarm', name: 'SWARM', color: '#ffb020', shape: 'cluster', trait: 'Fast pack of three. Weak alone, deadly together.', counter: 'PULSE — one shockwave sweeps the pack.' },
  { kind: 'dasher', name: 'DASHER', color: '#2ee6d6', shape: 'dart', trait: 'Telegraphs, then lunges in a straight line.', counter: 'GRAZE — kill it inside the Graze Ring.' },
  { kind: 'shielder', name: 'SHIELDER', color: '#8b7bff', shape: 'hexagon', trait: 'Front shield blocks every shot.', counter: 'FLANK — circle round and shoot its back.' },
  { kind: 'sniper', name: 'SNIPER', color: '#7ee081', shape: 'needle', trait: 'Long thin shots from the arena edge.', counter: 'RUSH — dash in before it locks on.' },
  { kind: 'bomber', name: 'BOMBER', color: '#ff3b30', shape: 'bomb', trait: 'Walks to the core and detonates.', counter: 'RANGE — pop it from far away.' },
];
const GUIDE_SHAPES = { hex: 'hexagon', diamond: 'triangle', tri: 'cluster', arrow: 'dart', shield: 'hexagon', cross: 'needle', circle: 'bomb' };
/** Guide rows from the single source (window.COUNTER_TABLE); fallback above. */
function guideRows() {
  const table = window.COUNTER_TABLE;
  if (!table) return GUIDE_ENEMIES_FALLBACK;
  const kinds = window.ENEMY_KINDS || GUIDE_ENEMIES_FALLBACK.map((e) => e.kind);
  const traits = Object.fromEntries(GUIDE_ENEMIES_FALLBACK.map((e) => [e.kind, e.trait]));
  return kinds.filter((k) => table[k]).map((k) => ({
    kind: k, name: table[k].name, color: table[k].color,
    shape: GUIDE_SHAPES[table[k].shape] || 'square', trait: traits[k] || '',
    counter: `${table[k].counter} — ${table[k].tip}`,
  }));
}

/** Word-wrap one string to lines that fit maxWidth (measured, not guessed). */
function wrapGuideText(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const GUIDE_RULES = [
  'GRAZE RING — kills close to YOU (the player) score double.',
  'Ring multiplier climbs +1 every 4 chain: x2 @4, x3 @8, x4 @12, x5 @16, x6 @20, x7 @24, x8 @28.',
  'Take a hit and the ring resets to x1. Risk is the reward.',
  'PARRY (SHIFT / RIGHT-CLICK) reflects shots — SPITTER\'s weakness.',
  'DASH (SPACE) grants brief invulnerability — shatters IRONCLAD, sweeps the SWARM.',
  'Every 5th wave: the CLOCKWORK OVERLORD. Break its core, not its shell.',
  'Protect the WARDEN CORE. If its HP hits zero, the siege ends.',
];

/** Boss attack patterns, one line per phase (numbers from bossController.js:
 * radial 10 bullets / 3.0s, aimed 3-bullet fan / 2.2s + swarm pair / 6.5s,
 * spiral 8 bullets + charge at 420 / 2.6s). Each line is kept short enough
 * to fit the panel in one measured line — verified by the probe, not guessed. */
const BOSS_PATTERNS = [
  'PHASE 1 — RADIAL BURST: 10 bullets in a ring every 3.0s. Keep moving through the gaps.',
  'PHASE 2 — AIMED SPREAD + SUMMONS: 3-bullet fan every 2.2s, a swarm pair every 6.5s. Kill them first.',
  'PHASE 3 — SPIRAL + CHARGE: 8-bullet spiral, then a charge at 420. Dash through it while invulnerable.',
];

function drawGuideMiniature(ctx, shape, color, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  if (shape === 'square') {
    ctx.fillRect(-11, -11, 22, 22);
    ctx.strokeRect(-11, -11, 22, 22);
  } else if (shape === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(12, 10);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'cluster') {
    for (const [ox, oy] of [[-7, 5], [7, 5], [0, -7]]) {
      ctx.beginPath();
      ctx.arc(ox, oy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (shape === 'dart') {
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(6, 10);
    ctx.lineTo(0, 5);
    ctx.lineTo(-6, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'hexagon') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      else ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'needle') {
    ctx.fillRect(-2, -14, 4, 28);
  } else if (shape === 'bomb') {
    ctx.beginPath();
    ctx.arc(0, 1, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawGuidePanel(ctx, S, w, h) {
  const panelW = Math.min(880, w - 80);
  const panelH = Math.min(660, h - 60);
  const x = (w - panelW) / 2;
  const y = Math.max(10, (h - panelH) / 2 - 20); // D6: panel bottom y670 at 720p, so the Warden HP bar (y686) stays visible below the parchment.
  // Parchment card with a blueprint-blue inner frame.
  ctx.fillStyle = 'rgba(4, 5, 10, 0.72)';
  ctx.fillRect(0, 0, w, h);
  const grad = ctx.createLinearGradient(x, y, x, y + panelH);
  grad.addColorStop(0, '#f2e3b8');
  grad.addColorStop(1, '#d9c48a');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, panelW, panelH);
  ctx.strokeStyle = '#2b4a7a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 10, y + 10, panelW - 20, panelH - 20);
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 16, y + 16, panelW - 32, panelH - 32);
  // Header.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 30px monospace';
  ctx.fillText('CABINET FIELD GUIDE', w / 2, y + 56);
  ctx.fillStyle = '#6b4a1f';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('PRISM WARDEN: CLOCKWORK SIEGE  ·  KNOW THY ENEMY', w / 2, y + 80);
  ctx.strokeStyle = '#2b4a7a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 40, y + 94);
  ctx.lineTo(x + panelW - 40, y + 94);
  ctx.stroke();
  // Enemy rows.
  ctx.textAlign = 'left';
  const rowStartY = y + 118;
  const rowH = 38;
  const GUIDE_ENEMIES = guideRows();
  GUIDE_ENEMIES.forEach((enemy, i) => {
    const rowY = rowStartY + i * rowH;
    drawGuideMiniature(ctx, enemy.shape, enemy.color, x + 52, rowY);
    ctx.fillStyle = '#2b2118';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(enemy.name, x + 78, rowY - 2);
    ctx.fillStyle = '#4a3a20';
    ctx.font = '12px monospace';
    ctx.fillText(enemy.trait, x + 78, rowY + 14);
    ctx.fillStyle = '#1d4a7a';
    ctx.font = 'bold 12px monospace';
    // Counter column wraps to two lines inside the parchment: one line
    // overran the right edge and collided with the panel behind it.
    // Column runs x+440 .. panel inner edge (panelW-40), i.e. 400px wide —
    // measured: the longest trait (SWARM, 347px) ends at x+425, so x+400
    // still collided with counter line 2; x+440 clears it.
    const counterLines = wrapGuideText(ctx, `COUNTER: ${enemy.counter}`, panelW - 480);
    ctx.fillText(counterLines[0] || '', x + 440, rowY - 2);
    if (counterLines[1]) ctx.fillText(counterLines[1], x + 440, rowY + 14);
    if (i < GUIDE_ENEMIES.length - 1) {
      ctx.strokeStyle = 'rgba(43, 74, 122, 0.25)';
      ctx.beginPath();
      ctx.moveTo(x + 40, rowY + 24);
      ctx.lineTo(x + panelW - 40, rowY + 24);
      ctx.stroke();
    }
  });
  // Risk-reward rules block.
  const rulesY = rowStartY + GUIDE_ENEMIES.length * rowH + 8;
  ctx.fillStyle = '#2b4a7a';
  ctx.fillRect(x + 30, rulesY, panelW - 60, 2);
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('RISK-REWARD — THE GRAZE RING', x + 40, rulesY + 22);
  ctx.fillStyle = '#4a3a20';
  ctx.font = '12px monospace';
  GUIDE_RULES.forEach((rule, i) => {
    ctx.fillText(`• ${rule}`, x + 40, rulesY + 44 + i * 15);
  });
  // Boss pattern book: one line per Colossus phase, with its counter.
  const patternsY = rulesY + 44 + GUIDE_RULES.length * 15 + 6;
  ctx.fillStyle = '#2b4a7a';
  ctx.fillRect(x + 30, patternsY, panelW - 60, 2);
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('BOSS PATTERNS — GEARHEART COLOSSUS', x + 40, patternsY + 22);
  ctx.fillStyle = '#4a3a20';
  ctx.font = '12px monospace';
  BOSS_PATTERNS.forEach((pattern, i) => {
    ctx.fillText(`• ${pattern}`, x + 40, patternsY + 44 + i * 14);
  });
  // Footer: how to close.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6b4a1f';
  ctx.font = 'bold 13px monospace';
  const footer = S.mode === 'attract'
    ? 'PRESS ANY KEY TO START THE SIEGE'
    : 'PRESS G TO CLOSE — BACK TO THE SIEGE';
  ctx.fillText(footer, w / 2, y + panelH - 18);
}

function drawPrismGuide(ctx, S) {
  const state = S || {};
  const shouldShow = state.showGuide === true || state.mode === 'attract';
  if (!shouldShow) return;
  drawGuidePanel(ctx, state, ctx.canvas.width, ctx.canvas.height);
}

window.PrismGuide = { draw: drawPrismGuide, GUIDE_ENEMIES: GUIDE_ENEMIES_FALLBACK, GUIDE_RULES, BOSS_PATTERNS };
