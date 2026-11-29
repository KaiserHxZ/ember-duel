// Combat resolution for Ember Duel. One job: turn button presses into
// hits — movement, jumps, dashes, blocks, strikes, projectiles, knockback,
// hitstun, chip damage and knockouts — at the fixed 60-step timestep.
// Rendering and sound arrive through the `fx` hooks, never the reverse.

import { ARENA_LEFT, ARENA_RIGHT, GRAVITY, JUMP_SPEED, BLOCK_CHIP_FRACTION, DASH_SPEED, DASH_FRAMES } from './config.js';
import { fighterHurtbox } from './fighters.js';
import { moveFor, moveHitbox, movePhase, moveTotalFrames } from './moves.js';

export function boxesOverlap(a, b) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

export function shiftBox(box, dy) {
  return { left: box.left, right: box.right, top: box.top + dy, bottom: box.bottom + dy };
}

export function canAct(fighter) {
  return fighter.state !== 'ko' && fighter.hitstun <= 0 && fighter.blockstun <= 0 && fighter.moveId === null;
}

export function startMove(fighter, kind, fx) {
  if (!canAct(fighter) || !kind) return false;
  const move = moveFor(fighter, kind);
  fighter.moveId = kind;
  fighter.moveFrame = 0;
  fighter.moveHitDone = false;
  fighter.state = 'attack';
  fighter.stateFrame = 0;
  fighter.vx = fighter.facing * move.lunge * 0.12;
  return true;
}

export function cancelIntoBuffered(fighter, fx) {
  if (fighter.bufferedMove && fighter.bufferFrames > 0) {
    const kind = fighter.bufferedMove;
    fighter.bufferedMove = null;
    fighter.bufferFrames = 0;
    return startMove(fighter, kind, fx);
  }
  return false;
}

function applyBlocking(fighter, input) {
  fighter.blocking = Boolean(input.block) && fighter.onGround && fighter.moveId === null && fighter.hitstun <= 0 && fighter.blockstun <= 0;
  fighter.crouching = Boolean(input.crouch) && fighter.onGround && !fighter.blocking;
}

function stepMovement(fighter, foe, input, frame) {
  if (fighter.dashing > 0) {
    fighter.dashing -= 1;
    fighter.vx = fighter.dashDir * DASH_SPEED;
  } else if (fighter.moveId === null && fighter.hitstun <= 0 && fighter.blockstun <= 0 && fighter.state !== 'ko') {
    if (fighter.blocking || fighter.crouching) {
      fighter.vx *= 0.6;
    } else {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      fighter.vx = dir * fighter.def.speed;
      if (dir !== 0) fighter.walkPhase += 0.35;
      if (dir !== 0 && fighter.onGround) {
        if (input.dashTap && frame - fighter.lastTapFrame <= 14 && fighter.lastTapDir === dir) {
          fighter.dashing = DASH_FRAMES;
          fighter.dashDir = dir;
        }
        if (input.dashTap) {
          fighter.lastTapDir = dir;
          fighter.lastTapFrame = frame;
        }
      }
    }
  } else if (fighter.onGround) {
    fighter.vx *= 0.82;
  }

  if (input.jump && fighter.onGround && fighter.moveId === null && fighter.hitstun <= 0 && !fighter.blocking) {
    fighter.vy = fighter.def.jump || JUMP_SPEED;
    fighter.onGround = false;
    fighter.state = 'jump';
  }

  fighter.x += fighter.vx;
  if (!fighter.onGround) {
    fighter.vy -= GRAVITY;
    fighter.y += fighter.vy;
    if (fighter.y <= 0) {
      fighter.y = 0;
      fighter.vy = 0;
      fighter.onGround = true;
    }
  }
  if (fighter.x < ARENA_LEFT) fighter.x = ARENA_LEFT;
  if (fighter.x > ARENA_RIGHT) fighter.x = ARENA_RIGHT;

  // Fighters cannot walk through each other on the ground.
  const gap = Math.abs(fighter.x - foe.x);
  const minGap = (fighter.def.width + foe.def.width) / 2 - 6;
  if (fighter.onGround && foe.onGround && gap < minGap && gap > 0) {
    const push = (minGap - gap) / 2;
    const dir = fighter.x < foe.x ? -1 : 1;
    fighter.x += dir * push;
    foe.x -= dir * push;
  }
  if (fighter.x < ARENA_LEFT) fighter.x = ARENA_LEFT;
  if (fighter.x > ARENA_RIGHT) fighter.x = ARENA_RIGHT;
}

function stepActiveMove(fighter, foe, match, fx) {
  if (fighter.moveId === null) return;
  const move = moveFor(fighter, fighter.moveId);
  fighter.moveFrame += 1;
  const phase = movePhase(move, fighter.moveFrame);
  if (phase === 'startup' && fighter.moveFrame === Math.floor(move.startup / 2)) {
    fighter.vx += fighter.facing * move.lunge * 0.06;
  }
  if (phase === 'active' && !fighter.moveHitDone) {
    if (move.projectile && fighter.moveFrame === move.startup + 1) {
      match.projectiles.push(makeProjectile(fighter, move));
      fighter.moveHitDone = true;
      if (fx && fx.onSpecial) fx.onSpecial(fighter, move);
    } else if (!move.projectile) {
      const box = shiftBox(moveHitbox(fighter, move), -fighter.y);
      const hurt = shiftBox(fighterHurtbox(foe), -foe.y);
      if (boxesOverlap(box, hurt)) {
        fighter.moveHitDone = true;
        resolveHit(fighter, foe, move, match, fx, box);
      }
    }
  }
  if (fighter.moveFrame >= moveTotalFrames(move)) {
    // A strike that never connected whiffs: a soft whoosh on recovery.
    if (!fighter.moveHitDone && !move.projectile && fx && fx.onWhiff) fx.onWhiff(fighter.moveId);
    fighter.moveId = null;
    fighter.moveFrame = 0;
    fighter.state = 'idle';
    cancelIntoBuffered(fighter, fx);
  }
}

export function makeProjectile(fighter, move) {
  return {
    owner: fighter,
    move,
    x: fighter.x + fighter.facing * (fighter.def.width / 2 + 14),
    y: 84,
    vx: fighter.facing * 9.5,
    travelled: 0,
    maxTravel: move.reach,
    alive: true,
    id: Math.random(),
  };
}

export function stepProjectiles(match, fx) {
  for (const shot of match.projectiles) {
    if (!shot.alive) continue;
    shot.x += shot.vx;
    shot.travelled += Math.abs(shot.vx);
    const foe = match.fighters.find((f) => f !== shot.owner);
    const hurt = shiftBox(fighterHurtbox(foe), -foe.y);
    const box = { left: shot.x - 18, right: shot.x + 18, top: -shot.y - 20, bottom: -shot.y + 20 };
    if (foe.state !== 'ko' && boxesOverlap(box, hurt)) {
      shot.alive = false;
      resolveHit(shot.owner, foe, shot.move, match, fx, box);
    }
    if (shot.travelled >= shot.maxTravel || shot.x < ARENA_LEFT - 40 || shot.x > ARENA_RIGHT + 40) {
      shot.alive = false;
      if (fx && fx.onEmberBurst) fx.onEmberBurst(shot.x, -shot.y);
    }
  }
  match.projectiles = match.projectiles.filter((shot) => shot.alive);
}

export function resolveHit(attacker, defender, move, match, fx, box) {
  const facingAttacker = (defender.x - attacker.x) * attacker.facing > 0 || Math.abs(defender.x - attacker.x) < 4;
  const isBlocked = defender.blocking && facingAttacker && !move.grab && move.kind !== 'throw';
  const contactX = (Math.max(box.left, shiftBox(fighterHurtbox(defender), -defender.y).left) + Math.min(box.right, shiftBox(fighterHurtbox(defender), -defender.y).right)) / 2;
  const contactY = -defender.y - defender.def.height * 0.55;
  if (isBlocked) {
    const chip = Math.max(1, Math.round(move.chip || move.damage * BLOCK_CHIP_FRACTION));
    defender.health = Math.max(1, defender.health - chip);
    defender.blockstun = Math.max(defender.blockstun, Math.round(move.hitstun * 0.6));
    defender.blockFlash = 8;
    defender.vx = attacker.facing * 2.2;
    defender.state = 'block';
    if (fx) {
      fx.onBlock(contactX, contactY, move);
      fx.onChip(defender, chip);
    }
    return 'blocked';
  }
  defender.health = Math.max(0, defender.health - move.damage);
  defender.hitstun = move.hitstun;
  defender.hurtFlash = 8;
  defender.moveId = null;
  defender.moveFrame = 0;
  defender.blocking = false;
  defender.state = 'hit';
  defender.vx = attacker.facing * move.knockback;
  if (move.launches && defender.onGround) {
    defender.vy = 7.5;
    defender.onGround = false;
  }
  if (fx) {
    fx.onHit(contactX, contactY, move, defender);
    fx.onDamage(defender, move.damage, move.name);
  }
  if (defender.health <= 0) {
    defender.state = 'ko';
    defender.koPose = 1;
    if (fx && fx.onKnockout) fx.onKnockout(defender, attacker);
  }
  return 'hit';
}

// One fixed step for one fighter: blocking, movement, buffered moves,
// the active move, timers. `input` is this step's control state.
export function stepFighter(fighter, foe, input, match, fx, frame) {
  if (fighter.state === 'ko') {
    fighter.hurtFlash = Math.max(0, fighter.hurtFlash - 1);
    return;
  }
  fighter.hurtFlash = Math.max(0, fighter.hurtFlash - 1);
  fighter.blockFlash = Math.max(0, fighter.blockFlash - 1);
  fighter.attackFlash = Math.max(0, fighter.attackFlash - 1);
  if (fighter.hitstun > 0) fighter.hitstun -= 1;
  if (fighter.blockstun > 0) fighter.blockstun -= 1;
  if (fighter.bufferFrames > 0) fighter.bufferFrames -= 1;
  else fighter.bufferedMove = null;

  applyBlocking(fighter, input);

  if (input.move && input.moveEdge) {
    if (!startMove(fighter, input.move, fx)) {
      fighter.bufferedMove = input.move;
      fighter.bufferFrames = 10;
    }
  }
  if (fighter.moveId === null && fighter.hitstun <= 0 && fighter.blockstun <= 0) {
    cancelIntoBuffered(fighter, fx);
  }

  stepMovement(fighter, foe, input, frame);
  stepActiveMove(fighter, foe, match, fx);

  if (fighter.moveId === null && fighter.hitstun <= 0 && fighter.blockstun <= 0 && fighter.state !== 'ko') {
    if (!fighter.onGround) fighter.state = 'jump';
    else if (fighter.blocking) fighter.state = 'block';
    else if (fighter.crouching) fighter.state = 'crouch';
    else if (Math.abs(fighter.vx) > 0.4) fighter.state = 'walk';
    else fighter.state = 'idle';
  }
  fighter.stateFrame += 1;
  fighter.facing = fighter.x < foe.x ? 1 : -1;
  if (fighter.moveId !== null) fighter.facing = fighter.x < foe.x ? 1 : -1;
}

export function faceEachOther(a, b) {
  a.facing = a.x < b.x ? 1 : -1;
  b.facing = b.x < a.x ? 1 : -1;
}
