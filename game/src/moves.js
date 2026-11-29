// Move tables for Ember Duel. One job: the frame data of every counted
// move — its reach, damage, startup, active and recovery frames — so the
// match-up is readable: fast moves are short and light, slow moves reach
// further and hurt more, and every whiff can be punished.
// Frames are counted at the fixed 60 steps per second. Reach is in pixels
// from the attacker's centre; damage is health points.

export const MOVE_KINDS = ['jab', 'heavy', 'kick', 'special', 'throw'];

export const MOVE_TABLES = {
  bara: {
    jab:     { name: 'Coal Jab',    kind: 'jab',     startup: 6,  active: 3, recovery: 14, reach: 66,  damage: 5,  chip: 1, knockback: 3.2, hitstun: 11, hitstop: 3, height: 'mid',  lunge: 6 },
    heavy:   { name: 'Furnace Hammer', kind: 'heavy', startup: 14, active: 4, recovery: 26, reach: 82,  damage: 12, chip: 3, knockback: 7.5, hitstun: 20, hitstop: 6, height: 'mid',  lunge: 10 },
    kick:    { name: 'Stoker Kick', kind: 'kick',    startup: 10, active: 3, recovery: 20, reach: 92,  damage: 9,  chip: 2, knockback: 5.5, hitstun: 16, hitstop: 4, height: 'low',  lunge: 8 },
    special: { name: 'Coal Burst',  kind: 'special', startup: 18, active: 6, recovery: 30, reach: 158, damage: 14, chip: 4, knockback: 8.0, hitstun: 22, hitstop: 6, height: 'mid',  lunge: 4, projectile: true },
    throw:   { name: 'Anvil Uppercut', kind: 'throw', startup: 12, active: 3, recovery: 28, reach: 62,  damage: 11, chip: 0, knockback: 6.0, hitstun: 24, hitstop: 5, height: 'high', lunge: 8, launches: true },
  },
  nara: {
    jab:     { name: 'Spark Flick', kind: 'jab',     startup: 4,  active: 2, recovery: 8,  reach: 56,  damage: 4,  chip: 1, knockback: 2.4, hitstun: 9,  hitstop: 2, height: 'mid',  lunge: 8 },
    heavy:   { name: 'Ember Cross', kind: 'heavy',   startup: 9,  active: 3, recovery: 16, reach: 68,  damage: 8,  chip: 2, knockback: 5.0, hitstun: 15, hitstop: 4, height: 'mid',  lunge: 12 },
    kick:    { name: 'Runner Kick', kind: 'kick',    startup: 7,  active: 3, recovery: 13, reach: 80,  damage: 6,  chip: 2, knockback: 4.2, hitstun: 13, hitstop: 3, height: 'low',  lunge: 10 },
    special: { name: 'Spark Dash',  kind: 'special', startup: 8,  active: 4, recovery: 18, reach: 128, damage: 9,  chip: 3, knockback: 6.5, hitstun: 17, hitstop: 4, height: 'mid',  lunge: 46, projectile: false },
    throw:   { name: 'Rising Knee', kind: 'throw',   startup: 6,  active: 2, recovery: 16, reach: 50,  damage: 7,  chip: 0, knockback: 4.5, hitstun: 18, hitstop: 3, height: 'high', lunge: 6, launches: true },
  },
  sela: {
    jab:     { name: 'Lantern Tap', kind: 'jab',     startup: 7,  active: 3, recovery: 13, reach: 78,  damage: 5,  chip: 1, knockback: 3.0, hitstun: 11, hitstop: 3, height: 'mid',  lunge: 5 },
    heavy:   { name: 'Staff Sweep', kind: 'heavy',   startup: 13, active: 4, recovery: 22, reach: 100, damage: 10, chip: 3, knockback: 6.5, hitstun: 18, hitstop: 5, height: 'low',  lunge: 7 },
    kick:    { name: 'Keeper Kick', kind: 'kick',    startup: 9,  active: 3, recovery: 17, reach: 104, damage: 8,  chip: 2, knockback: 5.0, hitstun: 15, hitstop: 4, height: 'mid',  lunge: 8 },
    special: { name: 'Lantern Arc', kind: 'special', startup: 16, active: 5, recovery: 26, reach: 176, damage: 12, chip: 4, knockback: 7.0, hitstun: 20, hitstop: 5, height: 'mid',  lunge: 3, projectile: true },
    throw:   { name: 'Hood Uppercut', kind: 'throw', startup: 11, active: 3, recovery: 24, reach: 66,  damage: 9,  chip: 0, knockback: 5.5, hitstun: 22, hitstop: 4, height: 'high', lunge: 7, launches: true },
  },
  damar: {
    jab:     { name: 'Grappler Jab', kind: 'jab',    startup: 6,  active: 3, recovery: 14, reach: 60,  damage: 5,  chip: 1, knockback: 3.0, hitstun: 11, hitstop: 3, height: 'mid',  lunge: 6 },
    heavy:   { name: 'Timber Slam', kind: 'heavy',   startup: 15, active: 4, recovery: 28, reach: 72,  damage: 13, chip: 3, knockback: 7.0, hitstun: 20, hitstop: 6, height: 'mid',  lunge: 9 },
    kick:    { name: 'Root Kick',   kind: 'kick',    startup: 11, active: 3, recovery: 20, reach: 84,  damage: 9,  chip: 2, knockback: 5.5, hitstun: 16, hitstop: 4, height: 'low',  lunge: 8 },
    special: { name: 'Ember Grip',  kind: 'special', startup: 10, active: 3, recovery: 24, reach: 66,  damage: 12, chip: 0, knockback: 5.0, hitstun: 24, hitstop: 5, height: 'mid',  lunge: 14, grab: true },
    throw:   { name: 'Clinch Toss', kind: 'throw',   startup: 8,  active: 3, recovery: 20, reach: 58,  damage: 10, chip: 0, knockback: 8.5, hitstun: 22, hitstop: 5, height: 'high', lunge: 10, launches: true },
  },
};

export function moveFor(fighter, kind) {
  const table = MOVE_TABLES[fighter.def.id] || MOVE_TABLES.bara;
  return table[kind];
}

export function moveTotalFrames(move) {
  return move.startup + move.active + move.recovery;
}

export function movePhase(move, frame) {
  if (frame < move.startup) return 'startup';
  if (frame < move.startup + move.active) return 'active';
  return 'recovery';
}

// The strike zone of an active move, in arena coordinates. The front
// edge sits `reach` pixels ahead of the attacker's centre.
export function moveHitbox(attacker, move) {
  const front = attacker.x + attacker.facing * move.reach;
  const back = attacker.x + attacker.facing * (attacker.def.width / 2);
  const top = move.height === 'low' ? -70 : move.height === 'high' ? -attacker.def.height - 6 : -attacker.def.height + 18;
  return {
    left: Math.min(front, back),
    right: Math.max(front, back),
    top,
    bottom: 0,
  };
}

export function moveListFor(fighter) {
  return MOVE_KINDS.map((kind) => ({ kind, ...moveFor(fighter, kind) }));
}
