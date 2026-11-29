// The fighter roster for Ember Duel. One job: who the four ember-keepers
// are — their stats, colours, silhouettes and personalities — and the
// factory that turns a roster entry into a live fighter in a match.
// All four are original characters invented for this game.

export const FIGHTER_DEFS = [
  {
    id: 'bara',
    name: 'BARA',
    title: 'Coal-Stoker',
    blurb: 'Slow, heavy, unstoppable once he is close.',
    speed: 3.1,
    jump: 14.0,
    health: 115,
    height: 148,
    width: 62,
    shoulder: 74,
    hip: 46,
    head: 30,
    colours: { skin: '#c98a5e', cloth: '#d8432b', trim: '#ff8c2e', dark: '#5a1f16', accent: '#ffd23c' },
    silhouette: 'bulk',
    hat: 'horns',
    weapon: 'none',
    taunt: 'The forge remembers.',
  },
  {
    id: 'nara',
    name: 'NARA',
    title: 'Spark-Runner',
    blurb: 'Fast feet, quick hands, hits that sting.',
    speed: 5.4,
    jump: 16.5,
    health: 88,
    height: 158,
    width: 44,
    shoulder: 52,
    hip: 36,
    head: 26,
    colours: { skin: '#e8b98a', cloth: '#1f9e8f', trim: '#ffd23c', dark: '#0e4a44', accent: '#aef2e4' },
    silhouette: 'slim',
    hat: 'scarf',
    weapon: 'none',
    taunt: 'Catch me if you can.',
  },
  {
    id: 'sela',
    name: 'SELA',
    title: 'Lantern-Keeper',
    blurb: 'Long reach. Her lantern arc keeps you away.',
    speed: 3.9,
    jump: 15.0,
    health: 98,
    height: 152,
    width: 48,
    shoulder: 56,
    hip: 38,
    head: 27,
    colours: { skin: '#f0c9a0', cloth: '#7a4fd0', trim: '#ffb35c', dark: '#3a2066', accent: '#e8d5ff' },
    silhouette: 'robed',
    hat: 'hood',
    weapon: 'staff',
    taunt: 'Mind the light.',
  },
  {
    id: 'damar',
    name: 'DAMAR',
    title: 'Ember-Grappler',
    blurb: 'Grabs through your guard. Fear the clinch.',
    speed: 3.5,
    jump: 14.5,
    health: 108,
    height: 162,
    width: 58,
    shoulder: 68,
    hip: 44,
    head: 29,
    colours: { skin: '#8a5a3b', cloth: '#4d7a2e', trim: '#e8e0b0', dark: '#243d16', accent: '#ffb35c' },
    silhouette: 'tall',
    hat: 'none',
    weapon: 'gloves',
    taunt: 'Come closer. Closer still.',
  },
];

export function fighterDefById(id) {
  return FIGHTER_DEFS.find((def) => def.id === id) || FIGHTER_DEFS[0];
}

export function fighterDefAt(index) {
  return FIGHTER_DEFS[((index % FIGHTER_DEFS.length) + FIGHTER_DEFS.length) % FIGHTER_DEFS.length];
}

// A live fighter: position, velocity, health, pose state and the move
// currently playing. `facing` is 1 (right) or -1 (left).
export function createFighter(def, side, x) {
  return {
    def,
    side,
    x,
    y: 0,
    vx: 0,
    vy: 0,
    facing: side === 0 ? 1 : -1,
    health: def.health,
    maxHealth: def.health,
    onGround: true,
    crouching: false,
    blocking: false,
    dashing: 0,
    dashDir: 0,
    state: 'idle',
    stateFrame: 0,
    moveId: null,
    moveFrame: 0,
    moveHitDone: false,
    hitstun: 0,
    blockstun: 0,
    wins: 0,
    hurtFlash: 0,
    blockFlash: 0,
    attackFlash: 0,
    walkPhase: 0,
    koPose: 0,
    winPose: 0,
    bufferedMove: null,
    bufferFrames: 0,
    lastTapDir: 0,
    lastTapFrame: -999,
    thrown: false,
  };
}

export function resetFighterForRound(fighter, x) {
  fighter.x = x;
  fighter.y = 0;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = fighter.side === 0 ? 1 : -1;
  fighter.health = fighter.maxHealth;
  fighter.onGround = true;
  fighter.crouching = false;
  fighter.blocking = false;
  fighter.dashing = 0;
  fighter.state = 'idle';
  fighter.stateFrame = 0;
  fighter.moveId = null;
  fighter.moveFrame = 0;
  fighter.moveHitDone = false;
  fighter.hitstun = 0;
  fighter.blockstun = 0;
  fighter.hurtFlash = 0;
  fighter.blockFlash = 0;
  fighter.koPose = 0;
  fighter.winPose = 0;
  fighter.bufferedMove = null;
  fighter.bufferFrames = 0;
  fighter.thrown = false;
}

export function fighterHurtbox(fighter) {
  const crouchShrink = fighter.crouching ? 26 : 0;
  const koShrink = fighter.state === 'ko' ? 62 : 0;
  return {
    left: fighter.x - fighter.def.width / 2,
    right: fighter.x + fighter.def.width / 2,
    top: -fighter.def.height + crouchShrink + koShrink,
    bottom: 0,
  };
}
