// Ember Duel — main loop and screens. One job: own the game state
// machine (title, how-to, fighter select, fight, match end), run the
// fixed 60-step timestep with hitstop and KO slow-motion, and wire
// combat events to sparks, shake and synthesised sound.

import { VIEW_WIDTH, VIEW_HEIGHT, FLOOR_Y, ROUND_SECONDS, WINS_TO_TAKE_MATCH, SLOWMO_FRAMES } from './config.js';
import { makeSeededRandom } from './random.js';
import { FIGHTER_DEFS, fighterDefById, createFighter, resetFighterForRound } from './fighters.js';
import { stepFighter, stepProjectiles, faceEachOther } from './combat.js';
import { createKeyboard, playerControl, emptyControl, P1_KEYS, P2_KEYS, describeControls } from './input.js';
import { createCpuBrain } from './ai.js';
import { buildStageDecor, drawStage } from './stage.js';
import {
  createEffects, drawFighterFigure, drawHud, drawProjectiles, drawSparks,
  drawPlayerTags, drawBanner, buttonRects, drawButton, pointInRect,
} from './render.js';
import { createAudio } from './audio.js';
import { shotFromQuery, applyShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const STEP_MS = 1000 / 60;

const query = shotFromQuery(window.location.search);
const seed = query.seed;
const rng = makeSeededRandom(seed);
const decor = buildStageDecor(rng);
const effects = createEffects();
const audio = createAudio();
const keyboard = createKeyboard();
keyboard.attach(window);
keyboard.attachMouse(canvas, (event) => {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT,
  };
});
const cpuBrain = createCpuBrain(makeSeededRandom(seed + 77));

let screen = 'title';
let showHowTo = false;
let soundOn = true;
let cpuOpponent = false;

const select = { cursor1: 0, cursor2: 1, locked1: false, locked2: false };

function buildMatch(defId1, defId2) {
  const fighters = [
    createFighter(fighterDefById(defId1), 0, 440),
    createFighter(fighterDefById(defId2), 1, 840),
  ];
  return {
    fighters,
    projectiles: [],
    round: 1,
    timerFrames: ROUND_SECONDS * 60,
    phase: 'intro',
    phaseFrame: 0,
    banner: null,
    roundWinner: null,
    matchWinner: null,
    hitstop: 0,
    slowmo: 0,
    introText: 'ROUND 1',
  };
}

let match = buildMatch('bara', 'nara');

const fx = {
  onHit(x, y, move, defender) {
    effects.addSpark(x, y, move.damage, '#ffd23c');
    effects.addSpark(x, y - 12, move.damage, '#ff7a1a');
    effects.addFloat(x, y - 44, `${move.name.toUpperCase()}! ${move.damage}`, '#ffd23c');
    effects.addShake(move.hitstop, move.damage >= 10 ? 7 : 4);
    match.hitstop = Math.max(match.hitstop, move.hitstop);
    audio.hit(move.damage);
  },
  onBlock(x, y) {
    effects.addBlockSpark(x, y);
    audio.block();
  },
  onChip(defender, chip) {
    effects.addFloat(defender.x, -defender.def.height - 30, `CHIP ${chip}`, '#aef2e4');
  },
  onDamage() {},
  onKnockout(defender, attacker) {
    match.slowmo = SLOWMO_FRAMES;
    match.roundWinner = attacker;
    match.phase = 'roundEnd';
    match.phaseFrame = 0;
    match.banner = { text: 'K.O.!', sub: `${attacker.def.name} WINS THE ROUND` };
    audio.knockout();
  },
  onSpecial(fighter, move) {
    audio.special();
    effects.addSpark(fighter.x + fighter.facing * 40, -90, 6, '#ffb35c');
  },
  onWhiff() {
    audio.whiff();
  },
  onEmberBurst(x, y) {
    effects.addSpark(x, y, 4, '#ff7a1a');
  },
};

function startRound(roundNumber) {
  match.round = roundNumber;
  match.timerFrames = ROUND_SECONDS * 60;
  match.phase = 'intro';
  match.phaseFrame = 0;
  match.banner = null;
  match.roundWinner = null;
  match.projectiles = [];
  match.hitstop = 0;
  match.slowmo = 0;
  resetFighterForRound(match.fighters[0], 440);
  resetFighterForRound(match.fighters[1], 840);
  faceEachOther(match.fighters[0], match.fighters[1]);
}

function startMatch() {
  const def1 = FIGHTER_DEFS[select.cursor1].id;
  const def2 = FIGHTER_DEFS[select.cursor2].id;
  match = buildMatch(def1, def2);
  screen = 'fight';
  audio.ensure();
  audio.startDrone();
  audio.bell();
}

function endRoundByTimeout() {
  const [p1, p2] = match.fighters;
  if (p1.health === p2.health) {
    match.roundWinner = null;
    match.banner = { text: 'DRAW!', sub: 'THE ROUND IS FOUGHT AGAIN' };
  } else {
    match.roundWinner = p1.health > p2.health ? p1 : p2;
    match.banner = { text: 'TIME!', sub: `${match.roundWinner.def.name} WINS THE ROUND` };
  }
  match.phase = 'roundEnd';
  match.phaseFrame = 0;
  audio.bell();
}

function settleRound() {
  const winner = match.roundWinner;
  if (winner) {
    winner.wins += 1;
    winner.state = 'win';
    winner.winPose = 1;
    const loser = match.fighters.find((f) => f !== winner);
    if (loser.health > 0) loser.state = 'idle';
  }
  if (winner && winner.wins >= WINS_TO_TAKE_MATCH) {
    match.matchWinner = winner;
    match.banner = { text: 'WINNER!', sub: `${winner.def.name} TAKES THE MATCH ${winner.wins} – ${match.fighters.find((f) => f !== winner).wins}` };
    screen = 'matchEnd';
    audio.bell();
  } else {
    startRound(match.round + 1);
  }
}

function stepFight(frame) {
  if (match.phase === 'intro') {
    match.phaseFrame += 1;
    if (match.phaseFrame === 1) match.banner = { text: `ROUND ${match.round}`, sub: 'GET READY' };
    if (match.phaseFrame === 50) match.banner = { text: 'FIGHT!', sub: null };
    if (match.phaseFrame >= 78) {
      match.phase = 'fight';
      match.phaseFrame = 0;
      match.banner = null;
      audio.bell();
    }
    return;
  }
  if (match.phase === 'roundEnd') {
    match.phaseFrame += 1;
    if (match.slowmo > 0) match.slowmo -= 1;
    if (match.phaseFrame >= 95) settleRound();
    return;
  }
  if (match.phase !== 'fight') return;

  if (match.hitstop > 0) {
    match.hitstop -= 1;
    return;
  }

  const control1 = playerControl(keyboard, P1_KEYS, null);
  const control2 = cpuOpponent
    ? cpuBrain.decide(match.fighters[1], match.fighters[0], frame)
    : playerControl(keyboard, P2_KEYS, null);
  stepFighter(match.fighters[0], match.fighters[1], control1, match, fx, frame);
  stepFighter(match.fighters[1], match.fighters[0], control2, match, fx, frame);
  stepProjectiles(match, fx);
  effects.update();

  match.timerFrames -= 1;
  if (match.timerFrames <= 0) {
    match.timerFrames = 0;
    endRoundByTimeout();
  }
  const loser = match.fighters.find((f) => f.health <= 0);
  if (loser && match.phase === 'fight') {
    match.phase = 'roundEnd';
    match.phaseFrame = 0;
  }
}

function updateStatus() {
  const [p1, p2] = match.fighters;
  statusLine.textContent = `${screen}: ${p1.def.name} ${Math.max(0, p1.health)}/${p1.maxHealth} vs ${p2.def.name} ${Math.max(0, p2.health)}/${p2.maxHealth}, round ${match.round}, ${describeControls()}`;
}

function drawTitleScreen(frame) {
  drawStage(ctx, decor, frame);
  ctx.textAlign = 'center';
  ctx.font = 'bold 96px sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#7a2d12';
  ctx.strokeText('EMBER DUEL', VIEW_WIDTH / 2, 210);
  ctx.fillStyle = '#ffd23c';
  ctx.fillText('EMBER DUEL', VIEW_WIDTH / 2, 210);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#f5e6c8';
  ctx.fillText('Two ember-keepers. One forge yard. Best of three rounds.', VIEW_WIDTH / 2, 262);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = 'rgba(245, 230, 200, 0.9)';
  ctx.fillText('An original two-player fighting game — keyboard + mouse, no network, no downloads.', VIEW_WIDTH / 2, 296);
  // Two idle fighters flanking the title buttons.
  const left = createFighter(fighterDefById('bara'), 0, 300);
  const right = createFighter(fighterDefById('nara'), 1, 980);
  left.state = 'idle';
  right.state = 'idle';
  drawFighterFigure(ctx, left, frame);
  drawFighterFigure(ctx, right, frame);
  for (const rect of buttonRects('title')) {
    drawButton(ctx, rect, pointInRect(keyboard.mouse.x, keyboard.mouse.y, rect));
  }
  if (showHowTo) drawHowToPanel();
}

function drawHowToPanel() {
  ctx.fillStyle = 'rgba(20, 10, 26, 0.94)';
  ctx.beginPath();
  ctx.roundRect(240, 120, 800, 470, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('HOW TO PLAY', 280, 172);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '20px sans-serif';
  const lines = [
    'P1 — move A / D · jump W · crouch S · block hold E',
    'P1 — attacks: F jab · G heavy · H kick · J special · T throw',
    'P2 — move ← / → · jump ↑ · crouch ↓ · block hold M',
    'P2 — attacks: K jab · L heavy · O kick · P special · U throw',
    'Numpad 1–5 / 0 work for P2 too. Double-tap ◀ ▶ to dash.',
    '',
    'Block cuts damage to chip only. Throws beat blocks.',
    'Slow moves reach further and hit harder — whiff, and you',
    'can be punished. Win 2 rounds to take the match.',
    'Mouse: menus, fighter select, rematch. Click anywhere',
    'to close this panel.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 280, 214 + i * 32));
}

function drawSelectScreen(frame) {
  drawStage(ctx, decor, frame);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('CHOOSE YOUR KEEPER', VIEW_WIDTH / 2, 92);
  ctx.font = '19px sans-serif';
  ctx.fillStyle = '#f5e6c8';
  ctx.fillText('P1 picks first (A / D + F), then P2 (← / → + K) — or click a card.', VIEW_WIDTH / 2, 126);
  ctx.fillText(`P2 mode: ${cpuOpponent ? 'CPU OPPONENT' : 'SECOND HUMAN'} — click the toggle below, or press C.`, VIEW_WIDTH / 2, 152);
  const cardW = 250;
  const gap = 26;
  const totalW = cardW * 4 + gap * 3;
  const startX = (VIEW_WIDTH - totalW) / 2;
  FIGHTER_DEFS.forEach((def, i) => {
    const x = startX + i * (cardW + gap);
    const y = 178;
    const isP1 = select.cursor1 === i;
    const isP2 = select.cursor2 === i;
    ctx.fillStyle = isP1 || isP2 ? 'rgba(255, 140, 46, 0.30)' : 'rgba(20, 10, 26, 0.94)';
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, 330, 12);
    ctx.fill();
    ctx.strokeStyle = isP1 ? '#ff8a6a' : isP2 ? '#7ad4ff' : '#ffd98a';
    ctx.lineWidth = isP1 || isP2 ? 4 : 2;
    ctx.stroke();
    ctx.fillStyle = def.colours.cloth;
    ctx.beginPath();
    ctx.roundRect(x + 18, y + 18, cardW - 36, 118, 10);
    ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.font = 'bold 58px sans-serif';
    ctx.fillText(def.name[0], x + cardW / 2, y + 100);
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(def.name, x + cardW / 2, y + 172);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = '16px sans-serif';
    ctx.fillText(def.title, x + cardW / 2, y + 200);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = 'rgba(245, 230, 200, 0.9)';
    wrapText(def.blurb, x + 20, y + 228, cardW - 40, 20);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = 'rgba(245, 230, 200, 0.85)';
    ctx.fillText(`HP ${def.health} · speed ${def.speed}`, x + cardW / 2, y + 288);
    if (isP1 || isP2) {
      ctx.font = 'bold 15px sans-serif';
      ctx.fillStyle = isP1 && isP2 ? '#ffd23c' : isP1 ? '#ff8a6a' : '#7ad4ff';
      ctx.fillText(isP1 && isP2 ? '◀ P1 · P2 ▶' : isP1 ? '◀ P1 ▶' : '◀ P2 ▶', x + cardW / 2, y + 312);
    }
  });
  for (const rect of buttonRects('select')) {
    const label = rect.id === 'cpu' ? `P2: ${cpuOpponent ? 'CPU' : 'HUMAN'}` : rect.label;
    drawButton(ctx, { ...rect, label }, pointInRect(keyboard.mouse.x, keyboard.mouse.y, rect));
  }
}

function wrapText(text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let lineY = y;
  ctx.textAlign = 'center';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x + maxWidth / 2, lineY);
      line = word;
      lineY += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x + maxWidth / 2, lineY);
  ctx.textAlign = 'left';
}

function drawFightScreen(frame) {
  ctx.save();
  if (effects.shakeMag > 0 && effects.shakeFrames > 0) {
    const mag = effects.shakeMag;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawStage(ctx, decor, frame);
  drawProjectiles(ctx, match.projectiles);
  for (const fighter of match.fighters) drawFighterFigure(ctx, fighter, frame);
  drawSparks(ctx, effects);
  drawPlayerTags(ctx, match);
  ctx.restore();
  drawHud(ctx, match, frame);
  if (match.banner) drawBanner(ctx, match.banner.text, match.banner.sub);
}

function drawMatchEndScreen(frame) {
  drawStage(ctx, decor, frame);
  // Showcase spots at the edges, clear of the centre buttons: the winner
  // raises a fist, the loser lies where the fight ended the round.
  const saved = match.fighters.map((fighter) => ({ x: fighter.x, facing: fighter.facing }));
  match.fighters[0].x = 300;
  match.fighters[0].facing = 1;
  match.fighters[1].x = 980;
  match.fighters[1].facing = -1;
  for (const fighter of match.fighters) drawFighterFigure(ctx, fighter, frame);
  match.fighters.forEach((fighter, i) => {
    fighter.x = saved[i].x;
    fighter.facing = saved[i].facing;
  });
  drawSparks(ctx, effects);
  if (match.banner) drawBanner(ctx, match.banner.text, match.banner.sub);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '20px sans-serif';
  const winner = match.matchWinner;
  if (winner) ctx.fillText(`${winner.def.name} — ${winner.def.title} — takes the forge yard.`, VIEW_WIDTH / 2, 392);
  for (const rect of buttonRects('matchEnd')) {
    drawButton(ctx, rect, pointInRect(keyboard.mouse.x, keyboard.mouse.y, rect));
  }
}

function handleClicks() {
  if (!keyboard.mouse.clicked) return;
  const { x, y } = keyboard.mouse;
  audio.ensure();
  if (showHowTo) {
    showHowTo = false;
    return;
  }
  if (screen === 'title') {
    for (const rect of buttonRects('title')) {
      if (pointInRect(x, y, rect)) {
        if (rect.id === 'start') { screen = 'select'; audio.select(); }
        if (rect.id === 'howto') { showHowTo = true; audio.select(); }
      }
    }
    return;
  }
  if (screen === 'select') {
    const cardW = 250;
    const gap = 26;
    const totalW = cardW * 4 + gap * 3;
    const startX = (VIEW_WIDTH - totalW) / 2;
    for (let i = 0; i < 4; i += 1) {
      const rect = { x: startX + i * (cardW + gap), y: 178, w: cardW, h: 330 };
      if (pointInRect(x, y, rect)) {
        if (!select.locked1) { select.cursor1 = i; select.locked1 = true; }
        else if (!select.locked2) { select.cursor2 = i; select.locked2 = true; }
        audio.select();
      }
    }
    for (const rect of buttonRects('select')) {
      if (pointInRect(x, y, rect)) {
        if (rect.id === 'cpu') { cpuOpponent = !cpuOpponent; audio.select(); }
        if (rect.id === 'fight') startMatch();
      }
    }
    return;
  }
  if (screen === 'matchEnd') {
    for (const rect of buttonRects('matchEnd')) {
      if (pointInRect(x, y, rect)) {
        if (rect.id === 'rematch') { startMatch(); }
        if (rect.id === 'select') {
          select.locked1 = false;
          select.locked2 = false;
          screen = 'select';
        }
        audio.select();
      }
    }
  }
}

function handleKeys() {
  if (keyboard.pressed.has('Escape')) {
    screen = 'title';
    showHowTo = false;
  }
  if (keyboard.pressed.has('KeyN')) {
    soundOn = !audio.toggleMute();
  }
  if (screen === 'title') {
    if (keyboard.pressed.has('Enter') || keyboard.pressed.has('Space')) screen = 'select';
  } else if (screen === 'select') {
    if (keyboard.pressed.has('KeyC')) cpuOpponent = !cpuOpponent;
    if (!select.locked1) {
      if (keyboard.pressed.has('KeyA')) select.cursor1 = (select.cursor1 + 3) % 4;
      if (keyboard.pressed.has('KeyD')) select.cursor1 = (select.cursor1 + 1) % 4;
      if (keyboard.pressed.has('KeyF')) { select.locked1 = true; audio.select(); }
    } else if (!select.locked2) {
      if (keyboard.pressed.has('ArrowLeft')) select.cursor2 = (select.cursor2 + 3) % 4;
      if (keyboard.pressed.has('ArrowRight')) select.cursor2 = (select.cursor2 + 1) % 4;
      if (keyboard.pressed.has('KeyK')) { select.locked2 = true; audio.select(); }
    } else if (keyboard.pressed.has('Enter')) {
      startMatch();
    }
    if (keyboard.pressed.has('Backspace')) {
      select.locked2 = false;
      select.locked1 = false;
    }
  } else if (screen === 'matchEnd') {
    if (keyboard.pressed.has('KeyR')) startMatch();
  }
}

let frame = 0;
let lastTime = 0;
let accumulator = 0;
let staged = false;

function renderFrame() {
  if (screen === 'title') drawTitleScreen(frame);
  else if (screen === 'select') drawSelectScreen(frame);
  else if (screen === 'matchEnd') drawMatchEndScreen(frame);
  else drawFightScreen(frame);
  updateStatus();
}

function loop(time) {
  requestAnimationFrame(loop);
  if (lastTime === 0) lastTime = time;
  let delta = time - lastTime;
  lastTime = time;
  if (delta > 250) delta = 250;
  accumulator += delta;
  let stepped = false;
  while (accumulator >= STEP_MS) {
    accumulator -= STEP_MS;
    frame += 1;
    if (!staged) {
      handleKeys();
      handleClicks();
      if (screen === 'fight') {
        if (match.slowmo > 0 && frame % 2 === 0) {
          // KO slow motion: half speed while the slow-mo counter runs.
        } else {
          stepFight(frame);
        }
      } else {
        effects.update();
      }
    }
    stepped = true;
    keyboard.endStep();
  }
  if (stepped || staged) renderFrame();
  else renderFrame();
}

// Staged screenshot scenes: pose the game, freeze the fight, keep the
// embers drifting so the render is a living frame of the real game.
if (query.shot) {
  staged = true;
  const scene = applyShotScene(match, query.shot, effects);
  screen = scene.screen;
  if (query.shot === 'start') {
    select.cursor1 = 0;
    select.cursor2 = 1;
  }
  if (scene.banner) match.banner = scene.banner;
  match.phase = 'fight';
  renderFrame();
}

window.__emberDuel = { get screen() { return screen; }, get match() { return match; }, version: 'ember-duel-1' };

requestAnimationFrame(loop);
