// spriteDefs.js — PRISM WARDEN: CLOCKWORK SIEGE (v2.0 visual overhaul)
// Layered procedural draw instructions, one function per sprite. 100%
// original, 0 dependencies, 0 external assets, 0 network, deterministic
// (no Math.random anywhere — every coordinate below is a fixed literal).
// HARD RULE (standing): no figure is ever a plain geometric shape. Every
// sprite is a layered real-world form built from many parts — armour plates,
// rivets, gears, cloth, limbs, barrels, lenses — with a 3-tone cel shade
// (base / dark shadow tone / light top tone) + a specular glint on metal
// and crystal. A circle or polygon here is only ever ONE PART of a figure.
//
// Contract with spriteBaker.js: each drawX(g) receives a 2d context whose
// origin is already translated to the sprite centre (64,64 of the 128x128
// bake canvas) and draws facing +x (right). Figures span roughly +/-58px.
// Feet / ground contact sit near y = +48. The baker adds the dark outline.
(function () {
  'use strict';
  var SIZE = 128;

  // ---------- tiny part helpers (parts, never whole figures) ----------
  function E(g, x, y, rx, ry, fill, stroke, lw) { // filled ellipse part
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); }
  }
  function C(g, x, y, r, fill, stroke, lw) { E(g, x, y, r, r, fill, stroke, lw); }
  function P(g, pts, fill, stroke, lw) { // filled polygon part
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.lineJoin = 'round'; g.stroke(); }
  }
  function R(g, x, y, w, h, r, fill, stroke, lw) { // rounded-rect plate
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
    g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
    g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
    g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); }
  }
  function L(g, x1, y1, x2, y2, color, lw) { // strut / shaft / limb line
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
    g.strokeStyle = color; g.lineWidth = lw || 2; g.lineCap = 'round'; g.stroke();
  }
  function rivet(g, x, y) { C(g, x, y, 2.2, '#e8c96a', '#0b0d12', 1); }
  function glint(g, x, y, r) { // specular highlight dot
    C(g, x, y, r, 'rgba(255,255,255,0.92)'); C(g, x + r, y + r, r * 0.45, 'rgba(255,255,255,0.7)');
  }
  function gear(g, cx, cy, r, teeth, fill, stroke) { // toothed gear wheel
    var pts = [], i, a, rr;
    for (i = 0; i < teeth * 2; i++) {
      a = (i / (teeth * 2)) * Math.PI * 2 - Math.PI / 2;
      rr = i % 2 === 0 ? r : r * 0.78;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    P(g, pts, fill, stroke, 2.5);
    C(g, cx, cy, r * 0.42, '#2b2118', stroke, 2);
    C(g, cx, cy, r * 0.16, '#e8c96a', stroke, 1.5);
  }
  function plume(g, x, y, len, color) { // cloth / flame flutter strip
    P(g, [[x, y], [x + len, y - 7], [x + len + 9, y], [x + len, y + 7]], color, '#0b0d12', 1.5);
  }

  // ---------- PLAYER: Prism Warden — copper-gold armoured human guard ----
  function drawPlayer(g) {
    // Wind-blown cloak behind the body (deep teal cloth, gold hem).
    P(g, [[-8, -26], [-46, -34], [-52, 6], [-40, 34], [-14, 26], [-6, 0]], '#1d4d5e', '#0b0d12', 2);
    P(g, [[-40, 34], [-52, 6], [-46, -2], [-34, 30]], '#2a6b80', null, 0);
    L(g, -44, 28, -14, 22, '#d4af69', 2); // gold hem line
    // Running legs: rear leg back, front leg forward, brass greaves + boots.
    L(g, -4, 8, -22, 34, '#6e5320', 7); L(g, -22, 34, -30, 46, '#3a2c14', 8);
    L(g, 4, 8, 20, 30, '#8a6a2a', 7); L(g, 20, 30, 30, 44, '#4a3a1a', 8);
    E(g, -30, 46, 8, 4, '#2b2118', '#0b0d12', 1.5); E(g, 30, 44, 8, 4, '#2b2118', '#0b0d12', 1.5);
    // Torso: brass cuirass, dark shadow side, pale chest plate, belt.
    R(g, -14, -26, 30, 38, 7, '#c9a24b', '#0b0d12', 2.5);
    R(g, 2, -26, 14, 38, 7, '#8a6a2a', null, 0);
    R(g, -10, -20, 16, 16, 5, '#e8c96a', null, 0);
    R(g, -14, 6, 30, 7, 3, '#3a2c14', '#0b0d12', 1.5); rivet(g, 0, 9);
    glint(g, -4, -14, 2.5);
    // Rear arm tucked back; front arm gripping the crystal spear.
    L(g, -10, -18, -26, 2, '#8a6a2a', 6); C(g, -26, 2, 5, '#d4af69', '#0b0d12', 1.5);
    L(g, 6, -16, 26, -2, '#c9a24b', 6); C(g, 26, -2, 5, '#e8c96a', '#0b0d12', 1.5);
    // Crystal spear: long shaft + faceted glowing prism head.
    L(g, 24, -52, 34, 34, '#7a5a28', 4);
    P(g, [[34, -52], [44, -34], [38, -22], [30, -34]], '#7fe7ff', '#0b0d12', 2);
    P(g, [[34, -52], [39, -34], [34, -22]], '#ffffff', null, 0);
    C(g, 36, -34, 3, '#ffffff'); glint(g, 38, -44, 2);
    // Head: brass helm, cyan visor slit, red crest plume.
    C(g, 2, -36, 11, '#c9a24b', '#0b0d12', 2.5);
    R(g, -4, -40, 14, 5, 2, '#7fe7ff', '#0b0d12', 1.5);
    plume(g, -4, -46, 16, '#ff5a4d'); C(g, 8, -44, 2, '#e8c96a');
  }

  // ---------- IRONCLAD: riveted steel giant with gears + steam hammer ----
  function drawIronclad(g) {
    gear(g, -34, -6, 17, 8, '#8d99ae', '#0b0d12'); // shoulder gear
    gear(g, 34, 20, 15, 8, '#6b7688', '#0b0d12'); // hip gear
    // Heavy tread feet + stout legs.
    R(g, -30, 34, 24, 12, 4, '#3a3f4d', '#0b0d12', 2); R(g, 8, 34, 24, 12, 4, '#3a3f4d', '#0b0d12', 2);
    R(g, -24, 12, 12, 24, 3, '#5a6373', '#0b0d12', 2); R(g, 14, 12, 12, 24, 3, '#5a6373', '#0b0d12', 2);
    // Wide riveted torso: base plate, dark side, pale top plate, rivets.
    R(g, -34, -28, 68, 44, 8, '#8d99ae', '#0b0d12', 2.5);
    R(g, 12, -28, 22, 44, 8, '#5a6373', null, 0);
    R(g, -28, -22, 40, 14, 5, '#b9c4d6', null, 0);
    rivet(g, -26, -20); rivet(g, -26, 8); rivet(g, 26, -20); rivet(g, 26, 8); rivet(g, 0, -12);
    // Glowing furnace core + exhaust pipe with steam puffs.
    C(g, 0, 2, 8, '#ff5a4d', '#0b0d12', 2); C(g, 0, 2, 4, '#ffd27a'); glint(g, -2, 0, 2);
    L(g, 30, -28, 40, -44, '#4a5064', 6); C(g, 42, -48, 5, '#dfe8ff', '#0b0d12', 1.5); C(g, 48, -54, 3.5, '#ffffff');
    // Steam hammer: thick arm + block head held high on the right.
    L(g, 28, -14, 46, -30, '#6b7688', 8);
    R(g, 38, -46, 22, 16, 3, '#4a5064', '#0b0d12', 2.5); R(g, 38, -46, 22, 6, 3, '#8d99ae', null, 0);
    // Small helm visor under the brow plate.
    R(g, -12, -38, 24, 10, 4, '#2b2118', '#0b0d12', 2); C(g, -4, -33, 2.5, '#ffd27a'); C(g, 6, -33, 2.5, '#ffd27a');
  }

  // ---------- SPITTER: scorpion construct with acid cannon ---------------
  function drawSpitter(g) {
    // Six jointed legs, three per side.
    L(g, -14, 6, -30, 26, '#7a2a6e', 4); L(g, 0, 8, -6, 30, '#7a2a6e', 4); L(g, 12, 6, 6, 28, '#7a2a6e', 4);
    L(g, -14, 6, -32, -12, '#7a2a6e', 4); L(g, 0, 8, -8, -14, '#7a2a6e', 4); L(g, 12, 6, 4, -16, '#7a2a6e', 4);
    // Segmented tail curving up and over, ending in the acid cannon.
    L(g, -30, -4, -46, -22, '#a03a96', 7); L(g, -46, -22, -44, -42, '#a03a96', 7);
    C(g, -46, -22, 6, '#c65abd', '#0b0d12', 1.5);
    R(g, -52, -58, 16, 14, 4, '#3a3f4d', '#0b0d12', 2); // cannon barrel
    C(g, -44, -58, 6, '#7ee081', '#0b0d12', 2); C(g, -44, -58, 3, '#d6ffd6'); // acid muzzle glow
    C(g, -38, -60, 2.5, '#7ee081'); C(g, -32, -63, 2, '#7ee081'); // dripping acid
    // Chitin body: overlapping plates, dark belly, pale ridge.
    E(g, -4, 0, 34, 20, '#e26ee5', '#0b0d12', 2.5);
    E(g, -4, 8, 30, 12, '#8a2a80', null, 0);
    E(g, -8, -8, 22, 9, '#f2a0f2', null, 0);
    L(g, -24, -12, -24, 10, '#8a2a80', 2); L(g, -10, -14, -10, 12, '#8a2a80', 2); L(g, 4, -12, 4, 12, '#8a2a80', 2);
    // Claw arms forward + glowing acid sac + eyes.
    P(g, [[28, -6], [46, -12], [46, 0], [28, 2]], '#c65abd', '#0b0d12', 2);
    P(g, [[46, -12], [54, -6], [46, 0]], '#f2a0f2', '#0b0d12', 1.5);
    C(g, 8, 10, 7, '#7ee081', '#0b0d12', 2); C(g, 8, 10, 3.5, '#d6ffd6');
    C(g, 24, -10, 3, '#ff2e63', '#0b0d12', 1); C(g, 18, -13, 2.5, '#ff2e63', '#0b0d12', 1);
  }

  // ---------- SWARM: cluster of three copper insect drones ---------------
  function drone(g, cx, cy, s, tilt) {
    g.save(); g.translate(cx, cy); g.rotate(tilt); g.scale(s, s);
    // Veined wings: translucent amber membranes above the thorax.
    E(g, -8, -12, 11, 5, 'rgba(255,214,120,0.75)', '#0b0d12', 1.2);
    E(g, 8, -12, 11, 5, 'rgba(255,214,120,0.75)', '#0b0d12', 1.2);
    L(g, -8, -12, -16, -16, '#d4af69', 1); L(g, 8, -12, 16, -16, '#d4af69', 1);
    // Thorax + striped abdomen + head with antennae + stinger.
    E(g, 0, 0, 9, 11, '#c97e1e', '#0b0d12', 2);
    E(g, 0, 8, 6, 8, '#8a5a12', '#0b0d12', 1.5); L(g, -5, 6, 5, 6, '#ffd27a', 1.5); L(g, -5, 11, 5, 11, '#ffd27a', 1.5);
    C(g, 0, -12, 5, '#e8a33d', '#0b0d12', 1.5); C(g, -2, -13, 1.5, '#1d1206'); C(g, 2, -13, 1.5, '#1d1206');
    L(g, -3, -16, -8, -22, '#3a2c14', 1.5); L(g, 3, -16, 8, -22, '#3a2c14', 1.5);
    P(g, [[-2, 16], [2, 16], [0, 23]], '#3a2c14', '#0b0d12', 1);
    glint(g, -3, -4, 1.8);
    g.restore();
  }
  function drawSwarm(g) { drone(g, -20, 10, 1, -0.3); drone(g, 20, 12, 0.9, 0.35); drone(g, 0, -20, 1.05, 0); }

  // ---------- DASHER: mechanical wolf with bladed snout -------------------
  function drawDasher(g) {
    // Tail blades + running legs (front pair stretched, rear pair pushing).
    P(g, [[-38, -6], [-54, -14], [-50, -2], [-54, 6]], '#9adfe8', '#0b0d12', 1.5);
    L(g, -20, 10, -34, 30, '#1d6f6a', 5); L(g, -12, 12, -20, 34, '#1d6f6a', 5);
    L(g, 16, 10, 32, 28, '#2a8a80', 5); L(g, 24, 12, 38, 30, '#2a8a80', 5);
    // Sleek body: dark belly, pale back stripe, cyan energy seams.
    P(g, [[-38, -8], [-20, -20], [18, -18], [38, -6], [30, 10], [-24, 12]], '#2ee6d6', '#0b0d12', 2.5);
    P(g, [[-24, 12], [30, 10], [26, 4], [-20, 6]], '#14655e', null, 0);
    P(g, [[-20, -20], [18, -18], [14, -12], [-16, -13]], '#a5f5ee', null, 0);
    L(g, -8, -8, 8, -7, '#0b3d3a', 2);
    // Head: pointed ears, bladed snout, glowing eye, jaw blade.
    P(g, [[26, -18], [30, -32], [36, -18]], '#2ee6d6', '#0b0d12', 2);
    P(g, [[14, -18], [16, -30], [24, -18]], '#1d8a80', '#0b0d12', 2);
    P(g, [[28, -16], [54, -8], [54, -2], [30, -2]], '#2ee6d6', '#0b0d12', 2);
    P(g, [[54, -8], [62, -5], [54, -2]], '#dfe8ff', '#0b0d12', 1.5); // snout blade
    C(g, 36, -12, 3, '#ff2e63', '#0b0d12', 1);
    P(g, [[34, 0], [50, 2], [36, 6]], '#9adfe8', '#0b0d12', 1.2); // jaw blade
    glint(g, 20, -14, 2);
  }

  // ---------- SHIELDER: soldier with tower shield ------------------------
  function drawShielder(g) {
    // Tower shield: tall steel plate, boss, rivets, pale edge (front, left).
    R(g, -46, -34, 26, 68, 9, '#8b7bff', '#0b0d12', 2.5);
    R(g, -42, -28, 8, 56, 5, '#c9bfff', null, 0);
    C(g, -33, 0, 8, '#6a5ae0', '#0b0d12', 2); C(g, -33, 0, 3.5, '#e8c96a');
    rivet(g, -33, -24); rivet(g, -33, 24);
    // Armoured legs + boots under the shield.
    L(g, -6, 12, -12, 36, '#4a3a6e', 6); L(g, 8, 12, 14, 36, '#4a3a6e', 6);
    E(g, -12, 38, 8, 4, '#2b2118', '#0b0d12', 1.5); E(g, 14, 38, 8, 4, '#2b2118', '#0b0d12', 1.5);
    // Torso plates + pauldrons, sword hilt at the hip.
    R(g, -12, -24, 34, 38, 7, '#7a68e8', '#0b0d12', 2.5);
    R(g, -8, -18, 20, 12, 4, '#a99aff', null, 0);
    E(g, -8, -24, 9, 7, '#5a4ac0', '#0b0d12', 2); E(g, 18, -24, 9, 7, '#5a4ac0', '#0b0d12', 2);
    L(g, 20, 8, 30, 22, '#3a2c14', 4); C(g, 31, 24, 3, '#e8c96a', '#0b0d12', 1.5);
    // Helm with visor slit + plume, shield arm gripping the tower shield.
    C(g, 6, -34, 11, '#8b7bff', '#0b0d12', 2.5);
    R(g, 0, -38, 13, 4, 2, '#1d1230', '#0b0d12', 1.5);
    plume(g, 0, -44, 14, '#c9bfff'); glint(g, 2, -40, 2);
    L(g, -8, -14, -22, -2, '#6a5ae0', 6); C(g, -24, -2, 5, '#a99aff', '#0b0d12', 1.5);
  }

  // ---------- SNIPER: tripod automaton with lens rifle --------------------
  function drawSniper(g) {
    // Three jointed legs: two splayed front, one trailing back.
    L(g, 0, 6, -22, 22, '#4a7a3a', 5); L(g, -22, 22, -30, 40, '#4a7a3a', 4);
    L(g, 0, 6, 22, 22, '#4a7a3a', 5); L(g, 22, 22, 30, 40, '#4a7a3a', 4);
    L(g, 0, 6, 2, 26, '#3a5e2e', 5); L(g, 2, 26, -4, 42, '#3a5e2e', 4);
    C(g, -30, 40, 3, '#2b2118'); C(g, 30, 40, 3, '#2b2118'); C(g, -4, 42, 3, '#2b2118');
    // Dome body: green plates, dark belly band, pale top, rivets.
    E(g, 0, -8, 24, 20, '#7ee081', '#0b0d12', 2.5);
    E(g, 0, 4, 22, 10, '#3a7a3e', null, 0);
    E(g, -6, -18, 14, 7, '#b8f5b8', null, 0);
    rivet(g, -14, -10); rivet(g, 14, -10); rivet(g, 0, -2);
    // Long rifle barrel with muzzle + scope lens (red glint) + antenna dish.
    L(g, 10, -14, 52, -22, '#2b4a2b', 5);
    R(g, 48, -26, 12, 7, 2, '#1d331d', '#0b0d12', 1.5);
    C(g, 8, -20, 6, '#3a5e2e', '#0b0d12', 2); C(g, 8, -20, 3, '#ff2e63'); C(g, 9, -21, 1.2, '#ffffff');
    L(g, -6, -26, -12, -40, '#4a7a3a', 3); C(g, -13, -42, 5, '#b8f5b8', '#0b0d12', 1.5);
    C(g, 0, -8, 4, '#ffd27a', '#0b0d12', 1.5); // core light
    glint(g, -10, -16, 2);
  }

  // ---------- BOMBER: powder-keg carrier with lit fuse --------------------
  function drawBomber(g) {
    // Stubby legs + boots under the keg.
    L(g, -10, 18, -14, 38, '#4a2c14', 6); L(g, 10, 18, 14, 38, '#4a2c14', 6);
    E(g, -14, 40, 8, 4, '#2b2118', '#0b0d12', 1.5); E(g, 14, 40, 8, 4, '#2b2118', '#0b0d12', 1.5);
    // Round powder keg: wood staves, iron hoops, pale top stave, rivets.
    E(g, 0, 0, 30, 32, '#b06a2a', '#0b0d12', 2.5);
    E(g, 0, -14, 28, 10, '#d89a4a', null, 0);
    E(g, 0, 12, 28, 10, '#7a4216', null, 0);
    L(g, -14, -28, -14, 28, '#7a4216', 2); L(g, 0, -30, 0, 30, '#7a4216', 2); L(g, 14, -28, 14, 28, '#7a4216', 2);
    E(g, 0, -20, 30, 5, '#3a3f4d', null, 0); E(g, 0, 20, 30, 5, '#3a3f4d', null, 0);
    rivet(g, -22, -20); rivet(g, 22, -20); rivet(g, -22, 20); rivet(g, 22, 20);
    // Backpack of small kegs + lit fuse sparking from the top.
    E(g, -34, -14, 10, 12, '#8a4a1a', '#0b0d12', 2); E(g, -34, 8, 10, 12, '#8a4a1a', '#0b0d12', 2);
    L(g, 6, -30, 14, -44, '#3a2c14', 3);
    C(g, 16, -46, 4, '#fff3a0', '#0b0d12', 1.5); C(g, 21, -50, 2.5, '#ffd27a'); C(g, 11, -51, 2, '#ff7b00');
    // Goggles + grinning fuse-holder face peeking over the keg.
    C(g, 0, -36, 9, '#e8c9a0', '#0b0d12', 2);
    C(g, -4, -37, 3, '#2b2118'); C(g, 4, -37, 3, '#2b2118');
    C(g, -4, -37, 1.2, '#7fe7ff'); C(g, 4, -37, 1.2, '#7fe7ff');
    L(g, -8, -44, 8, -44, '#3a2c14', 3);
  }

  // ---------- BOSS: Clockwork Overlord — tiered machine, twin gears -------
  function drawBoss(g) {
    // Wide base tier + twin drive gears.
    R(g, -52, 22, 104, 22, 6, '#4a3626', '#0b0d12', 2.5);
    gear(g, -32, 34, 14, 8, '#8d99ae', '#0b0d12'); gear(g, 32, 34, 14, 8, '#6b7688', '#0b0d12');
    // Middle tier: broad brass hull, dark side, rivet rows, furnace vents.
    R(g, -44, -14, 88, 38, 8, '#8d6a2a', '#0b0d12', 2.5);
    R(g, 22, -14, 22, 38, 8, '#5a4218', null, 0);
    R(g, -38, -8, 60, 10, 4, '#c9a24b', null, 0);
    rivet(g, -36, 4); rivet(g, -12, 4); rivet(g, 12, 4); rivet(g, 36, 4);
    // Cannon arms: left barrel, right barrel, muzzle rings.
    L(g, -44, -2, -56, 8, '#5a6373', 7); R(g, -62, 2, 12, 12, 4, '#2b2118', '#0b0d12', 2);
    L(g, 44, -2, 56, 8, '#5a6373', 7); R(g, 50, 2, 12, 12, 4, '#2b2118', '#0b0d12', 2);
    // Pulsing crystal core in a brass ring (the weak point).
    C(g, 0, 6, 13, '#d4af69', '#0b0d12', 2.5);
    P(g, [[0, -6], [9, 6], [0, 18], [-9, 6]], '#ff2e63', '#0b0d12', 2);
    P(g, [[0, -6], [4, 6], [0, 18]], '#ff8a9a', null, 0);
    glint(g, 2, 2, 2.5);
    // Crown tier: crown gear, gold eyes, smokestacks with smoke.
    gear(g, 0, -30, 20, 10, '#c9a24b', '#0b0d12');
    C(g, -12, -30, 3.5, '#ffd27a', '#0b0d12', 1.5); C(g, 12, -30, 3.5, '#ffd27a', '#0b0d12', 1.5);
    L(g, -38, -14, -44, -34, '#4a5064', 6); C(g, -45, -38, 4, '#dfe8ff', '#0b0d12', 1.5);
    L(g, 38, -14, 44, -34, '#4a5064', 6); C(g, 45, -38, 4, '#dfe8ff', '#0b0d12', 1.5);
  }

  // ---------- WARDEN CORE: glowing crystal tower on a stone plinth --------
  function drawWardenCore(g) {
    E(g, 0, 44, 34, 8, 'rgba(0,0,0,0.4)'); // ground shadow pad
    R(g, -34, 28, 68, 16, 4, '#3a3f4d', '#0b0d12', 2.5); // plinth blocks
    R(g, -28, 18, 56, 12, 4, '#4a5064', '#0b0d12', 2);
    L(g, -10, 28, -10, 44, '#2b2f3d', 2); L(g, 12, 28, 12, 44, '#2b2f3d', 2);
    E(g, 0, 20, 24, 6, '#d4af69', '#0b0d12', 2); // brass ring
    // Tall faceted crystal: pale face, cyan face, warm glowing heart.
    P(g, [[0, -52], [20, -18], [12, 18], [-12, 18], [-20, -18]], '#7fe7ff', '#0b0d12', 2.5);
    P(g, [[0, -52], [10, -16], [0, 18], [-2, -16]], '#ffffff', null, 0);
    P(g, [[0, -52], [20, -18], [12, 18], [0, 18]], '#4cc9f0', null, 0);
    L(g, 0, -52, 0, 18, 'rgba(255,255,255,0.7)', 1.5);
    C(g, 0, -12, 7, '#ffd27a', '#0b0d12', 2); C(g, 0, -12, 3.5, '#ffffff');
    glint(g, -6, -34, 2.5);
  }

  // ---------- TREE: dry branching tree (sway is animated by the game) -----
  function drawTree(g) {
    E(g, 0, 46, 26, 5, 'rgba(0,0,0,0.35)'); // root shadow
    // Gnarled trunk: dark bark, pale lit edge, root flares.
    P(g, [[-8, 46], [-10, 0], [-6, -22], [6, -22], [10, 0], [8, 46]], '#5a4028', '#0b0d12', 2);
    P(g, [[-6, 40], [-7, 0], [-4, -20], [0, -20], [1, 40]], '#8a6a42', null, 0);
    P(g, [[-14, 46], [-8, 38], [-2, 46]], '#3a2a18', '#0b0d12', 1.5);
    P(g, [[2, 46], [8, 38], [14, 46]], '#3a2a18', '#0b0d12', 1.5);
    // Bare branches: main limbs + twigs, copper leaves clinging on.
    L(g, -4, -20, -26, -38, '#5a4028', 5); L(g, -26, -38, -38, -50, '#5a4028', 3); L(g, -26, -38, -34, -30, '#5a4028', 2.5);
    L(g, 4, -22, 24, -40, '#5a4028', 5); L(g, 24, -40, 38, -52, '#5a4028', 3); L(g, 24, -40, 34, -32, '#5a4028', 2.5);
    L(g, 0, -20, 2, -48, '#5a4028', 4); L(g, 2, -48, -8, -58, '#5a4028', 2.5); L(g, 2, -48, 12, -58, '#5a4028', 2.5);
    E(g, -38, -50, 4, 3, '#c97e1e', '#0b0d12', 1); E(g, 38, -52, 4, 3, '#c97e1e', '#0b0d12', 1);
    E(g, 12, -58, 4, 3, '#c97e1e', '#0b0d12', 1); E(g, -8, -58, 3.5, 2.5, '#8a5a12', '#0b0d12', 1);
  }

  // ---------- GEAR: standalone clockwork gear (spins via drawGear) ------
  // Baked as its own 128x128 sprite ('gear'); the game rotates it per
  // frame with drawGear(ctx, x, y, radius, angle). The brass +x spoke +
  // rivet is the asymmetric marker — it proves the gear really turns.
  function drawGearSprite(g) {
    gear(g, 0, 0, 44, 12, '#8d99ae', '#0b0d12'); // toothed rim, steel
    C(g, 0, 0, 30, '#6b7688', '#0b0d12', 2); // dark inner ring
    var a, i; // six spokes; +x spoke is brass (asymmetry marker)
    for (i = 0; i < 6; i++) {
      a = i * Math.PI / 3;
      L(g, Math.cos(a) * 8, Math.sin(a) * 8, Math.cos(a) * 29, Math.sin(a) * 29,
        i === 0 ? '#e8c96a' : '#4a5064', i === 0 ? 5 : 4);
    }
    C(g, 29, 0, 3, '#e8c96a', '#0b0d12', 1.5); // brass rivet on gold spoke
    C(g, 0, 0, 12, '#2b2118', '#0b0d12', 2); // hub
    C(g, 0, 0, 5, '#e8c96a', '#0b0d12', 1.5); // brass axle pin
    glint(g, -16, -16, 3); // specular glint, top-left
  }

  // ---------- PARTICLES: spark / dust / ember (game draws the motion) -----
  function drawParticle(g, kind, size) {
    var s = size || 4;
    if (kind === 'dust') {
      C(g, 0, 0, s, 'rgba(210,190,160,0.85)'); C(g, -s, s * 0.5, s * 0.6, 'rgba(210,190,160,0.6)'); C(g, s, -s * 0.5, s * 0.5, 'rgba(210,190,160,0.6)');
    } else if (kind === 'ember') {
      C(g, 0, 0, s, '#ff7b00', '#0b0d12', 1); C(g, 0, 0, s * 0.5, '#ffd27a'); glint(g, -s * 0.3, -s * 0.3, s * 0.25);
    } else { // 'spark': 4-point star
      P(g, [[0, -s * 2], [s * 0.5, -s * 0.5], [s * 2, 0], [s * 0.5, s * 0.5], [0, s * 2], [-s * 0.5, s * 0.5], [-s * 2, 0], [-s * 0.5, -s * 0.5]], '#fff3a0', '#0b0d12', 1);
    }
  }

  var DRAW = {
    player: drawPlayer, ironclad: drawIronclad, spitter: drawSpitter,
    swarm: drawSwarm, dasher: drawDasher, shielder: drawShielder,
    sniper: drawSniper, bomber: drawBomber, boss: drawBoss,
    wardenCore: drawWardenCore, tree: drawTree, gear: drawGearSprite,
  };
  var NAMES = ['player', 'ironclad', 'spitter', 'swarm', 'dasher', 'shielder',
    'sniper', 'bomber', 'boss', 'wardenCore', 'tree', 'gear'];
  var api = { SIZE: SIZE, SPRITE_NAMES: NAMES, DRAW: DRAW, drawParticle: drawParticle };
  if (typeof window !== 'undefined') window.PrismSpriteDefs = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
