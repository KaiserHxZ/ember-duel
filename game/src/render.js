// Rendering for Ember Duel. One job: everything the eye sees — the
// fighters (procedural canvas figures, one silhouette each), the HUD with
// health bars and round pips, hit sparks, banners, and the title, select
// and match-end screens. All interface text is drawn on the canvas so
// screenshots show the complete game.

import { VIEW_WIDTH, VIEW_HEIGHT, FLOOR_Y, HUD_COLOURS, ROUND_SECONDS, WINS_TO_TAKE_MATCH } from './config.js';
import { moveFor, movePhase, moveListFor } from './moves.js';

export function createEffects() {
  return {
    sparks: [],
    floats: [],
    shakeFrames: 0,
    shakeMag: 0,
    addSpark(x, y, power, colour) {
      const count = power >= 10 ? 18 : 10;
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2 + power * 0.13;
        const speed = 2 + ((i * 37) % 5) + power * 0.25;
        this.sparks.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.5,
          life: 14 + (i % 8),
          maxLife: 22,
          size: 2 + (i % 3),
          colour: colour || (i % 3 === 0 ? '#ffd23c' : '#ff7a1a'),
        });
      }
    },
    addBlockSpark(x, y) {
      for (let i = 0; i < 8; i += 1) {
        this.sparks.push({
          x, y: y + i * 8 - 30,
          vx: (i % 2 === 0 ? 1 : -1) * (1 + i * 0.3),
          vy: -0.5,
          life: 10, maxLife: 10, size: 2, colour: '#aef2e4',
        });
      }
    },
    addFloat(x, y, text, colour) {
      this.floats.push({ x, y, text, life: 40, colour: colour || '#ffffff' });
    },
    addShake(frames, mag) {
      this.shakeFrames = Math.max(this.shakeFrames, frames);
      this.shakeMag = Math.max(this.shakeMag, mag);
    },
    update() {
      for (const spark of this.sparks) {
        spark.x += spark.vx;
        spark.y += spark.vy;
        spark.vy += 0.22;
        spark.life -= 1;
      }
      this.sparks = this.sparks.filter((s) => s.life > 0);
      for (const float of this.floats) {
        float.y -= 1.1;
        float.life -= 1;
      }
      this.floats = this.floats.filter((f) => f.life > 0);
      if (this.shakeFrames > 0) this.shakeFrames -= 1;
      else this.shakeMag = 0;
    },
  };
}

function limb(ctx, x1, y1, x2, y2, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawFighterFigure(ctx, fighter, frame) {
  const def = fighter.def;
  const c = def.colours;
  const feetY = FLOOR_Y - fighter.y;
  ctx.save();
  ctx.translate(fighter.x, feetY);
  ctx.scale(fighter.facing, 1);

  if (fighter.state === 'ko') {
    drawFallen(ctx, def, c);
    ctx.restore();
    return;
  }

  const bob = fighter.state === 'idle' ? Math.sin(frame / 18) * 2 : 0;
  const crouchDrop = fighter.crouching || fighter.state === 'crouch' ? def.height * 0.2 : 0;
  const lean = fighter.state === 'hit' ? -9 : fighter.state === 'block' ? 4 : fighter.state === 'walk' ? 5 : 2;
  const hipY = -def.height * 0.52 + crouchDrop - bob;
  const shoulderY = -def.height * 0.86 + crouchDrop - bob;
  const headY = -def.height * 0.95 + crouchDrop - bob;
  const scaleY = fighter.crouching ? 0.86 : 1;

  ctx.translate(lean * 0.4, 0);
  ctx.scale(1, scaleY);

  // Legs.
  const step = fighter.state === 'walk' ? Math.sin(fighter.walkPhase) * 14 : 0;
  const spread = def.silhouette === 'bulk' ? 15 : def.silhouette === 'slim' ? 10 : 12;
  limb(ctx, -4, hipY, -spread - step * 0.4, 0, def.hip * 0.34, c.dark);
  limb(ctx, 4, hipY, spread + step * 0.4, 0, def.hip * 0.34, c.dark);
  ctx.fillStyle = c.dark;
  ctx.fillRect(-spread - step * 0.4 - 8, -8, 17, 8);
  ctx.fillRect(spread + step * 0.4 - 9, -8, 17, 8);

  // Torso.
  ctx.fillStyle = c.cloth;
  const torsoW = def.shoulder;
  const torsoH = def.height * 0.42;
  ctx.beginPath();
  ctx.roundRect(-torsoW / 2, shoulderY, torsoW, torsoH, 10);
  ctx.fill();
  ctx.fillStyle = c.trim;
  ctx.fillRect(-torsoW / 2, shoulderY + torsoH - 10, torsoW, 7);
  if (def.silhouette === 'robed') {
    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.moveTo(-torsoW / 2, shoulderY + torsoH);
    ctx.lineTo(-torsoW / 2 - 8, 0);
    ctx.lineTo(torsoW / 2 + 8, 0);
    ctx.lineTo(torsoW / 2, shoulderY + torsoH);
    ctx.closePath();
    ctx.fill();
  }

  // Arms and the active strike.
  const strike = strikePose(fighter);
  const backArm = { x1: -6, y1: shoulderY + 8, x2: -20, y2: shoulderY + 34 };
  limb(ctx, backArm.x1, backArm.y1, backArm.x2, backArm.y2, 11, c.cloth);
  drawFist(ctx, backArm.x2, backArm.y2, 8, c.skin);
  if (strike) {
    if (strike.kind === 'kick') {
      limb(ctx, 4, hipY, strike.reach, -26 + crouchDrop, 13, c.dark);
      ctx.fillStyle = c.dark;
      ctx.fillRect(strike.reach - 4, -34 + crouchDrop, 18, 9);
    } else {
      const armY = strike.high ? shoulderY - 8 : shoulderY + 12;
      limb(ctx, 6, shoulderY + 8, strike.reach, armY, 12, c.cloth);
      drawFist(ctx, strike.reach, armY, strike.fist, c.skin);
      if (strike.arc) {
        ctx.strokeStyle = 'rgba(255, 210, 60, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(strike.reach * 0.6, armY, 26, -0.9, 0.9);
        ctx.stroke();
      }
    }
    if (def.weapon === 'staff' && strike.kind !== 'kick') {
      ctx.strokeStyle = '#8a5a3b';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(strike.reach - 26, shoulderY + 34);
      ctx.lineTo(strike.reach + 22, shoulderY - 6);
      ctx.stroke();
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath();
      ctx.arc(strike.reach + 24, shoulderY - 8, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fighter.state === 'block' || fighter.blocking) {
    limb(ctx, 6, shoulderY + 8, 26, shoulderY - 6, 12, c.cloth);
    drawFist(ctx, 26, shoulderY - 6, 8, c.skin);
    ctx.fillStyle = fighter.blockFlash > 0 ? 'rgba(174, 242, 228, 0.85)' : 'rgba(174, 242, 228, 0.35)';
    ctx.fillRect(30, shoulderY - 34, 8, 62);
  } else if (fighter.state === 'win' || fighter.winPose > 0) {
    limb(ctx, 6, shoulderY + 8, 22, shoulderY - 34, 12, c.cloth);
    drawFist(ctx, 22, shoulderY - 34, 9, c.skin);
  } else {
    limb(ctx, 6, shoulderY + 8, 24, shoulderY + 36, 11, c.cloth);
    drawFist(ctx, 24, shoulderY + 36, 8, c.skin);
  }

  // Head and headgear.
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(4, headY, def.head / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1220';
  ctx.beginPath();
  ctx.arc(10, headY - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  if (def.hat === 'horns') {
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.moveTo(-6, headY - 10);
    ctx.lineTo(-20, headY - 30);
    ctx.lineTo(-2, headY - 16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, headY - 10);
    ctx.lineTo(26, headY - 28);
    ctx.lineTo(18, headY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.dark;
    ctx.fillRect(-12, headY - 14, 32, 7);
  } else if (def.hat === 'scarf') {
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.moveTo(-6, headY + 8);
    ctx.quadraticCurveTo(-44, headY + 2 + Math.sin(frame / 10) * 5, -58, headY + 14);
    ctx.lineTo(-50, headY + 24);
    ctx.quadraticCurveTo(-30, headY + 18, -4, headY + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.cloth;
    ctx.fillRect(-12, headY + 6, 32, 8);
  } else if (def.hat === 'hood') {
    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.arc(2, headY - 4, def.head / 2 + 5, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
  }
  if (def.weapon === 'gloves') {
    ctx.fillStyle = c.trim;
    ctx.beginPath();
    ctx.arc(24, shoulderY + 36, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hurt flash: a white veil over the figure for a few frames.
  if (fighter.hurtFlash > 0) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-torsoW / 2, shoulderY - def.head, torsoW, def.height, 12);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawFallen(ctx, def, c) {
  ctx.fillStyle = c.cloth;
  ctx.beginPath();
  ctx.roundRect(-def.height * 0.52, -22, def.height * 0.62, 26, 9);
  ctx.fill();
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(-def.height * 0.52 - 6, -8, def.head / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.dark;
  ctx.fillRect(6, -20, 34, 9);
  ctx.fillRect(34, -20, 34, 9);
}

function drawFist(ctx, x, y, radius, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

// Where the striking limb ends this frame, for the renderer only. The
// real hit test lives in combat.js; this mirrors its reach so the picture
// and the hit agree.
function strikePose(fighter) {
  if (fighter.moveId === null) return null;
  const move = moveFor(fighter, fighter.moveId);
  const phase = movePhase(move, fighter.moveFrame);
  const reach = move.reach - fighter.def.width / 2;
  if (phase === 'startup') {
    const wind = fighter.moveFrame / Math.max(1, move.startup);
    return { kind: move.kind, reach: 26 - wind * 8, fist: 8, high: move.height === 'high', arc: false };
  }
  if (phase === 'active') {
    return { kind: move.kind, reach: Math.max(30, reach), fist: move.kind === 'heavy' ? 12 : 9, high: move.height === 'high', arc: move.kind === 'special' || move.kind === 'heavy' };
  }
  const back = 1 - (fighter.moveFrame - move.startup - move.active) / Math.max(1, move.recovery);
  return { kind: move.kind, reach: 26 + Math.max(0, reach - 26) * back, fist: 8, high: move.height === 'high', arc: false };
}

export function drawHealthBar(ctx, fighter, x, y, width, flip) {
  const ratio = Math.max(0, fighter.health / fighter.maxHealth);
  ctx.fillStyle = HUD_COLOURS.barBack;
  ctx.beginPath();
  ctx.roundRect(x, y, width, 26, 6);
  ctx.fill();
  ctx.strokeStyle = HUD_COLOURS.barEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  const fillW = (width - 8) * ratio;
  const fillX = flip ? x + width - 4 - fillW : x + 4;
  ctx.fillStyle = ratio < 0.25 ? HUD_COLOURS.p1HealthLow : (fighter.side === 0 ? HUD_COLOURS.p1Health : HUD_COLOURS.p2Health);
  ctx.beginPath();
  ctx.roundRect(fillX, y + 4, Math.max(0, fillW), 18, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (const mark of [0.25, 0.5, 0.75]) {
    ctx.fillRect(x + 4 + (width - 8) * mark, y + 4, 2, 18);
  }
}

export function drawHud(ctx, match, frame) {
  const [p1, p2] = match.fighters;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f5e6c8';
  ctx.fillText(`P1 · ${p1.def.name}`, 48, 36);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.name} · P2`, VIEW_WIDTH - 48, 36);
  drawHealthBar(ctx, p1, 48, 46, 512, false);
  drawHealthBar(ctx, p2, VIEW_WIDTH - 560, 46, 512, true);
  // Round pips: filled circles for rounds won, best of three.
  for (let i = 0; i < WINS_TO_TAKE_MATCH; i += 1) {
    ctx.fillStyle = i < p1.wins ? '#ffd23c' : 'rgba(245, 230, 200, 0.3)';
    ctx.beginPath();
    ctx.arc(60 + i * 26, 92, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.wins ? '#ffd23c' : 'rgba(245, 230, 200, 0.3)';
    ctx.beginPath();
    ctx.arc(VIEW_WIDTH - 60 - i * 26, 92, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer.
  const seconds = Math.max(0, Math.ceil(match.timerFrames / 60));
  ctx.fillStyle = '#1c1220';
  ctx.beginPath();
  ctx.roundRect(VIEW_WIDTH / 2 - 52, 40, 104, 52, 8);
  ctx.fill();
  ctx.strokeStyle = HUD_COLOURS.barEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = HUD_COLOURS.timer;
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(seconds), VIEW_WIDTH / 2, 78);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#f5e6c8';
  ctx.fillText(`ROUND ${match.round}`, VIEW_WIDTH / 2, 112);

  // Move lists, bottom corners: every counted move, named, with its key.
  drawMoveList(ctx, p1, 48, VIEW_HEIGHT - 128, false);
  drawMoveList(ctx, p2, VIEW_WIDTH - 48, VIEW_HEIGHT - 128, true);

  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(245, 230, 200, 0.85)';
  ctx.fillText('Double-tap ◀ ▶ to dash · N: sound on/off · Esc: back to title', VIEW_WIDTH / 2, VIEW_HEIGHT - 14);
}

function drawMoveList(ctx, fighter, x, y, rightAlign) {
  const keys = fighter.side === 0
    ? { jab: 'F', heavy: 'G', kick: 'H', special: 'J', throw: 'T', block: 'E' }
    : { jab: 'K', heavy: 'L', kick: 'O', special: 'P', throw: 'U', block: 'M' };
  const moves = moveListFor(fighter);
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = rightAlign ? 'right' : 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`${fighter.def.name} — ${fighter.def.title}`, x, y);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(245, 230, 200, 0.92)';
  moves.forEach((move, i) => {
    ctx.fillText(`${keys[move.kind]} ${move.name} · reach ${move.reach} · ${move.damage} dmg`, x, y + 19 + i * 17);
  });
  ctx.fillText(`Hold ${keys.block} to block (chip damage only)`, x, y + 19 + moves.length * 17);
  ctx.textAlign = 'left';
}

export function drawProjectiles(ctx, projectiles) {
  for (const shot of projectiles) {
    const screenY = FLOOR_Y - shot.y;
    ctx.fillStyle = 'rgba(255, 122, 26, 0.35)';
    ctx.beginPath();
    ctx.arc(shot.x, screenY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.arc(shot.x, screenY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath();
    ctx.arc(shot.x, screenY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 210, 60, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(shot.x - shot.vx * 3, screenY);
    ctx.lineTo(shot.x, screenY);
    ctx.stroke();
  }
}

export function drawSparks(ctx, effects) {
  for (const spark of effects.sparks) {
    ctx.globalAlpha = Math.max(0, spark.life / spark.maxLife);
    ctx.fillStyle = spark.colour;
    ctx.fillRect(spark.x - spark.size / 2, FLOOR_Y + spark.y - spark.size / 2, spark.size, spark.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const float of effects.floats) {
    ctx.globalAlpha = Math.min(1, float.life / 20);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = float.colour;
    ctx.strokeStyle = '#1c1220';
    ctx.lineWidth = 4;
    ctx.strokeText(float.text, float.x, FLOOR_Y + float.y);
    ctx.fillText(float.text, float.x, FLOOR_Y + float.y);
  }
  ctx.globalAlpha = 1;
}

export function drawPlayerTags(ctx, match) {
  ctx.textAlign = 'center';
  for (const fighter of match.fighters) {
    const topY = FLOOR_Y - fighter.y - fighter.def.height - 26;
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = fighter.side === 0 ? '#ff8a6a' : '#7ad4ff';
    ctx.fillText(fighter.side === 0 ? '▼ P1' : '▼ P2', fighter.x, topY);
  }
}

export function drawBanner(ctx, text, subtext) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = HUD_COLOURS.bannerEdge;
  ctx.strokeText(text, VIEW_WIDTH / 2, 300);
  ctx.fillStyle = HUD_COLOURS.banner;
  ctx.fillText(text, VIEW_WIDTH / 2, 300);
  if (subtext) {
    ctx.font = 'bold 30px sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(subtext, VIEW_WIDTH / 2, 352);
    ctx.fillStyle = '#f5e6c8';
    ctx.fillText(subtext, VIEW_WIDTH / 2, 352);
  }
  ctx.restore();
}

export function buttonRects(mode) {
  if (mode === 'title') {
    return [
      { id: 'start', label: 'START — 2 PLAYERS', x: 440, y: 470, w: 400, h: 64 },
      { id: 'howto', label: 'HOW TO PLAY', x: 440, y: 548, w: 400, h: 52 },
    ];
  }
  if (mode === 'select') {
    return [
      { id: 'fight', label: 'FIGHT!', x: 490, y: 600, w: 300, h: 62 },
      { id: 'cpu', label: 'P2: HUMAN / CPU', x: 490, y: 540, w: 300, h: 44 },
    ];
  }
  if (mode === 'matchEnd') {
    return [
      { id: 'rematch', label: 'REMATCH', x: 440, y: 480, w: 400, h: 62 },
      { id: 'select', label: 'CHANGE FIGHTERS', x: 440, y: 556, w: 400, h: 52 },
    ];
  }
  return [];
}

export function drawButton(ctx, rect, hovered) {
  ctx.fillStyle = hovered ? '#ff8c2e' : '#7a2d12';
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(rect.label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 8);
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function roundSecondsLeft(match) {
  return Math.max(0, Math.ceil(match.timerFrames / 60));
}
export { ROUND_SECONDS };
