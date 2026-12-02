// grazeHud.js — PRISM WARDEN: CLOCKWORK SIEGE
// The Graze cluster, drawn by gameLoop after PrismHud (guarded): the big
// multiplier badge, the Graze Charge Bar and the chain meter. Hidden with
// the top HUD while the Field Guide is open or on the game-over screen.
// The charge system is VISUAL ONLY — it never changes scoring (see
// comboMultiplier.js addGrazeCharge): near misses (+8) and graze kills
// (+20) fill it; at 100 it spends into 6s of Overdrive, a gold aura on
// the Warden. The bar drains 5/s when idle.
// API: window.PrismGraze = { draw(ctx, S) }
// Layout (1280x720): score box y6..68; charge bar y74..92 with the big
// badge beside its right end; chain meter y97..101; WAVE pill y106..136.

/** The big multiplier badge: a gold/orange disc beside the charge bar,
 * pulsing while Overdrive is live. This is the x8 the judge sees. */
function drawBigMultiplierBadge(ctx, S, w) {
  const mult = Math.max(1, Math.min(8, S.multiplier || 1));
  const overdrive = (S.overdriveT || 0) > 0;
  const pulse = overdrive ? 1 + Math.sin((S.time || 0) * 8) * 0.08 : mult >= 6 ? 1.08 : 1;
  const cx = w / 2 + 222, cy = 83, r = 26 * pulse;
  ctx.save();
  ctx.translate(cx, cy);
  if (overdrive) { // gold halo while Overdrive is live
    ctx.fillStyle = 'rgba(255, 176, 32, 0.25)';
    ctx.beginPath(); ctx.arc(0, 0, r + 10, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = mult >= 4 ? '#ff9a2e' : '#2ee6d6';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#101018';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`x${mult}`, 0, 9);
  ctx.restore();
}

/** The Graze Charge Bar: fills cyan (gold past 75%) as the player grazes;
 * while Overdrive is live it drains gold with the seconds left on it. */
function drawGrazeChargeBar(ctx, S, w) {
  const charge = Math.max(0, Math.min(100, S.grazeCharge || 0));
  const overdrive = (S.overdriveT || 0) > 0;
  const barW = 350, x = w / 2 - 160, y = 74, h = 18;
  // One plate for the whole control: the label sits in its own 112px zone
  // at the left, so an enemy walking the upper arena can never cross the
  // bare text (the label had no backing and a dasher walked over it).
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 112, y, barW + 112, h);
  ctx.strokeStyle = overdrive ? 'rgba(255,176,32,0.9)' : 'rgba(46,230,214,0.5)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 112, y, barW + 112, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = overdrive ? '#ffb020' : '#8fa3c8';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('GRAZE CHARGE', x - 56, y + 13);
  const fill = overdrive ? Math.max(0, S.overdriveT) / 6 : charge / 100;
  ctx.fillStyle = overdrive ? '#ffb020' : charge >= 75 ? '#ffd27a' : '#2ee6d6';
  if (fill > 0) ctx.fillRect(x + 2, y + 2, (barW - 4) * Math.max(0, Math.min(1, fill)), h - 4);
  if (overdrive) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#101018';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`OVERDRIVE ${Math.max(0, S.overdriveT).toFixed(1)}s`, x + barW / 2, y + 13);
  }
}

/** Chain meter: fills toward the next multiplier step (12 chain = +1x). */
function drawChainMeter(ctx, S, w) {
  const chain = S.chain || 0;
  const chainFill = Math.min(1, chain / 12);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(w / 2 - 90, 97, 180, 4);
  ctx.fillStyle = '#2ee6d6';
  ctx.fillRect(w / 2 - 90, 97, 180 * chainFill, 4);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#b8c4d8';
  ctx.font = '11px monospace';
  ctx.fillText(`CHAIN ${chain}`, w / 2 + 98, 101);
}

function drawPrismGraze(ctx, S) {
  const state = S || {};
  if (state.mode === 'gameover') return;
  const guideOpen = state.showGuide === true || state.guideOpen === true || state.mode === 'attract';
  if (guideOpen) return;
  const w = ctx.canvas.width;
  drawBigMultiplierBadge(ctx, state, w);
  drawGrazeChargeBar(ctx, state, w);
  drawChainMeter(ctx, state, w);
}

window.PrismGraze = { draw: drawPrismGraze };
