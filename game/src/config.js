// Ember Duel — arena and match constants. One job: every number the
// rest of the game shares, in one place, so tuning never hunts through files.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const FLOOR_Y = 596;
export const ARENA_LEFT = 96;
export const ARENA_RIGHT = 1184;
export const GRAVITY = 0.85;
export const JUMP_SPEED = 15.5;
export const WALK_PUSH = 2.2;
export const ROUND_SECONDS = 60;
export const WINS_TO_TAKE_MATCH = 2;
export const MAX_HEALTH = 100;
export const STEPS_PER_SECOND = 60;
export const HITSTOP_LIGHT = 3;
export const HITSTOP_HEAVY = 6;
export const SLOWMO_FRAMES = 48;
export const BLOCK_CHIP_FRACTION = 0.25;
export const DASH_SPEED = 11;
export const DASH_FRAMES = 12;
export const DOUBLE_TAP_WINDOW = 14;
export const INPUT_BUFFER_FRAMES = 10;
export const THROW_TECH_WINDOW = 0;

// Palette for the dusk forge yard. Warm ambers against a violet dusk so
// the fighters — drawn in saturated, contrasting colours — never blend
// into the stage.
export const STAGE_COLOURS = {
  skyTop: '#241a3d',
  skyMid: '#5a2d4d',
  horizon: '#e07b39',
  groundFar: '#4a2c33',
  groundNear: '#33202b',
  floorLine: '#ffb35c',
  furnaceGlow: '#ff7a1a',
  ember: '#ffb35c',
  shadow: 'rgba(20, 8, 24, 0.55)',
};

export const HUD_COLOURS = {
  barBack: '#1c1220',
  barEdge: '#f5e6c8',
  p1Health: '#ff5a3c',
  p1HealthLow: '#ffd23c',
  p2Health: '#3cc8ff',
  p2HealthLow: '#ffd23c',
  timer: '#f5e6c8',
  banner: '#ffd23c',
  bannerEdge: '#7a2d12',
};
