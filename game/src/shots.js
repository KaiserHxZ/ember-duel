// Deterministic staged scenes for Ember Duel. One job: given
// `?shot=<name>&seed=<n>`, pose the match exactly — positions, health,
// the active move, the banner — so screenshots are reproducible renders
// of the game's own code, not hand-made pictures.
// Modes: start, fight, special, ko, winner.

import { FLOOR_Y } from './config.js';
import { resetFighterForRound } from './fighters.js';
import { moveFor } from './moves.js';

export const SHOT_NAMES = ['start', 'fight', 'special', 'ko', 'winner'];

export function shotFromQuery(query) {
  const params = new URLSearchParams(query.startsWith('?') ? query : `?${query}`);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '1');
  return { shot: SHOT_NAMES.includes(shot) ? shot : null, seed: Number.isFinite(seed) ? seed : 1 };
}

function poseFighter(fighter, x, facing, overrides) {
  resetFighterForRound(fighter, x);
  fighter.facing = facing;
  Object.assign(fighter, overrides || {});
}

// Set the match up for a staged screenshot. Returns the screen the shot
// belongs on ('select', 'fight' or 'matchEnd') and the banner to show.
export function applyShotScene(match, name, effects) {
  const [p1, p2] = match.fighters;
  match.timerFrames = 47 * 60;
  match.round = 2;
  match.projectiles = [];
  effects.sparks = [];
  effects.floats = [];
  effects.shakeFrames = 0;
  effects.shakeMag = 0;

  if (name === 'start') {
    return { screen: 'select', banner: null };
  }

  if (name === 'fight') {
    poseFighter(p1, 540, 1, { health: 71, wins: 1 });
    poseFighter(p2, 690, -1, { health: 82, wins: 0 });
    p1.moveId = 'heavy';
    p1.moveFrame = moveFor(p1, 'heavy').startup + 1;
    p1.state = 'attack';
    p2.state = 'hit';
    p2.hitstun = 12;
    p2.hurtFlash = 8;
    p2.vx = 4;
    effects.addSpark(640, -110, 12, '#ffd23c');
    effects.addSpark(652, -96, 8, '#ff7a1a');
    effects.addFloat(652, -150, 'FURNACE HAMMER! 12', '#ffd23c');
    match.banner = null;
    return { screen: 'fight', banner: null };
  }

  if (name === 'special') {
    poseFighter(p1, 420, 1, { health: 88, wins: 0 });
    poseFighter(p2, 830, -1, { health: 94, wins: 1 });
    // Sela is player 1 here only if selected; the arc is staged as a
    // projectile mid-flight whatever the pair, so the shot always reads.
    p1.moveId = 'special';
    p1.moveFrame = moveFor(p1, 'special').startup + 2;
    p1.state = 'attack';
    p2.blocking = true;
    p2.state = 'block';
    p2.blockFlash = 8;
    match.projectiles = [{
      owner: p1,
      move: moveFor(p1, 'special'),
      x: 640,
      y: 84,
      vx: 9.5,
      travelled: 120,
      maxTravel: moveFor(p1, 'special').reach,
      alive: true,
      id: 7,
    }];
    effects.addSpark(700, -90, 6, '#aef2e4');
    effects.addFloat(700, -140, 'BLOCKED — chip damage', '#aef2e4');
    match.banner = null;
    return { screen: 'fight', banner: null };
  }

  if (name === 'ko') {
    // Player 2 is Nara in the default pair, so she is the one left
    // standing; the banner names the fighter the picture shows winning.
    poseFighter(p1, 564, 1, { health: 0, wins: 1 });
    poseFighter(p2, 716, -1, { health: 58, wins: 0 });
    p1.state = 'ko';
    p1.koPose = 1;
    p2.state = 'win';
    p2.winPose = 1;
    p2.moveId = null;
    effects.addSpark(600, -110, 14, '#ffd23c');
    effects.addSpark(590, -90, 10, '#ff7a1a');
    effects.addFloat(600, -210, 'K.O.!', '#ffd23c');
    match.banner = { text: 'K.O.!', sub: 'NARA WINS THE ROUND' };
    return { screen: 'fight', banner: match.banner };
  }

  if (name === 'winner') {
    poseFighter(p1, 300, 1, { health: 0, wins: 0 });
    poseFighter(p2, 980, -1, { health: 46, wins: 2 });
    p1.state = 'ko';
    p1.koPose = 1;
    p2.state = 'win';
    p2.winPose = 1;
    match.matchWinner = p2;
    match.banner = { text: 'WINNER!', sub: 'NARA TAKES THE MATCH 2 – 0' };
    return { screen: 'matchEnd', banner: match.banner };
  }

  return { screen: 'fight', banner: null };
}

export { FLOOR_Y };
