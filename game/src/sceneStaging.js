// sceneStaging.js — PRISM WARDEN: CLOCKWORK SIEGE
// Deterministic screenshot scenes, staged from ?scene=cover|guide|boss|gameover
// with the fixed seed 20261202 (see gameLoop.js). Each scene builds one exact
// frame — no live loop runs after staging — so the same URL always renders
// the same screenshot. Without a scene parameter the game starts in attract.

import { spawnWaveEnemies } from './enemyRegistry.js';
import { spawnBoss } from './bossController.js';
import { addFloater, spawnKillBurst } from './comboMultiplier.js';

/** Stage one named scene on S. `startGame` resets S to a fresh Wave 1 run. */
export function stageScene(name, S, rng, startGame) {
  if (name === 'cover') stageCoverScene(S, rng, startGame);
  else if (name === 'boss') stageBossScene(S, rng, startGame);
  else if (name === 'gameover') stageGameoverScene(S, rng);
  else if (name === 'guide') stageGuideScene(S, rng);
}

/** Cover: Wave 5 boss fight at the ×8 peak — the Colossus at phase 2, a
 * raider dying inside the Graze Ring, multiplier badge x8, HUD readable. */
// COVER: Wave 5 boss + graze ×8 — close-range graze ring doubles points toward the ×8 multiplier.
function stageCoverScene(S, rng, startGame) {
  startGame();
  S.wave = 5; S.score = 12480; S.chain = 24; S.multiplier = 8;
  S.grazeKills = 16; S.lives = 3; S.credits = 3;
  S.warden.hp = 78; S.player.x = 640; S.player.y = 480;
  S.hazard = { kind: 'surge', t: 0.6, strikeT: 0, strikeX: 0, strikeY: 0, telegraphT: 0 };
  spawnBoss(S, 5);
  S.boss.hp = Math.round(S.boss.maxHp * 0.55);
  S.boss.phase = 2;
  spawnWaveEnemies(S, rng, 5);
  S.enemies = S.enemies.slice(0, 5);
  // Fixed formation (no clock, no unseeded random): the first raider dies
  // inside the Graze Ring — 64 world units from the player, inside the
  // 110-unit ring — so the dashed ring, the graze floater and the burst
  // all read as one close-range graze kill at the ×8 peak.
  const spots = [[600, 430], [420, 300], [880, 320], [520, 240], [780, 600]];
  S.enemies.forEach((e, i) => { e.x = spots[i][0]; e.y = spots[i][1]; });
  S.shots.push(
    { x: 640, y: 460, vx: 0, vy: -520, from: 'player' },
    { x: 620, y: 462, vx: -120, vy: -500, from: 'player' },
    { x: 660, y: 462, vx: 120, vy: -500, from: 'player' },
    { x: 640, y: 240, vx: -300, vy: 300, from: 'enemy' },
    { x: 640, y: 240, vx: 300, vy: 300, from: 'enemy' },
  );
  addFloater(S, 600, 400, '+800 GRAZE x8', '#ff9f1c');
  addFloater(S, 278, 708, 'PHASE 2', '#ff3b30');
  addFloater(S, 880, 290, '+240', '#ffe66d');
  spawnKillBurst(S, 600, 430, '#ff9f1c', 22);
}

/** Boss: Wave 5, the Colossus at phase 2 under a surge hazard, adds in play. */
function stageBossScene(S, rng, startGame) {
  startGame();
  S.wave = 5; S.score = 8200; S.chain = 8; S.multiplier = 3;
  S.warden.hp = 64; S.player.x = 560; S.player.y = 520;
  S.hazard = { kind: 'surge', t: 0.6, strikeT: 0, strikeX: 0, strikeY: 0, telegraphT: 0 };
  spawnBoss(S, 5);
  S.boss.hp = Math.round(S.boss.maxHp * 0.55);
  S.boss.phase = 2;
  spawnWaveEnemies(S, rng, 5);
  S.enemies = S.enemies.slice(0, 6);
  // PHASE 2 label beside the boss HP bar, NOT on the boss sprite: world
  // (278,708) projects to screen ~(330,206) at 1280x720 — immediately left
  // of the boss bar (x 380..900, y 140..156), clear of the Colossus sprite.
  addFloater(S, 278, 708, 'PHASE 2', '#ff3b30');
}

/** Game over: final score, run stats and a filled high-score table. */
function stageGameoverScene(S, rng) {
  S.mode = 'gameover';
  S.wave = 5; S.score = 12840; S.maxChain = 23; S.counterKills = { ironclad: 2, spitter: 1, swarm: 2, dasher: 1, shielder: 1, sniper: 1, bomber: 1 }; S.grazeKills = 14;
  S.lives = 0; S.credits = 2; S.chain = 0; S.multiplier = 1;
  S.highScores = [18200, 15400, 12840, 9600, 7300];
  S.warden.hp = 0;
  spawnWaveEnemies(S, rng, 5);
}

/** Guide: attract mode with the Field Guide panel open over the arena. */
function stageGuideScene(S, rng) {
  S.mode = 'attract';
  S.guideOpen = true;
  S.showGuide = true;
  spawnWaveEnemies(S, rng, 2);
}
