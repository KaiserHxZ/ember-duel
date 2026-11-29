// The forge-yard stage for Ember Duel. One job: paint the dusk arena
// behind the fighters — sky, rooftops, furnace, anvil, floor — dark and
// calm enough that the bright fighters and sparks always read first.
// Ember positions are seeded, so the stage looks the same every run.

import { VIEW_WIDTH, VIEW_HEIGHT, FLOOR_Y, STAGE_COLOURS } from './config.js';
import { rangeRandom } from './random.js';

export function buildStageDecor(random) {
  const embers = [];
  for (let i = 0; i < 46; i += 1) {
    embers.push({
      x: rangeRandom(random, 20, VIEW_WIDTH - 20),
      y: rangeRandom(random, FLOOR_Y - 320, FLOOR_Y - 8),
      size: rangeRandom(random, 1.5, 4.2),
      drift: rangeRandom(random, 0.2, 0.7),
      sway: rangeRandom(random, 0.4, 1.6),
      phase: rangeRandom(random, 0, Math.PI * 2),
    });
  }
  const lanterns = [];
  for (let i = 0; i < 5; i += 1) {
    lanterns.push({ x: 150 + i * 245, y: 132 + (i % 2) * 26, sway: rangeRandom(random, 0, Math.PI * 2) });
  }
  const smoke = [];
  for (let i = 0; i < 9; i += 1) {
    smoke.push({ x: 1010 + i * 4, y: 210 - i * 16, size: 14 + i * 5, alpha: 0.16 - i * 0.012 });
  }
  return { embers, lanterns, smoke };
}

export function drawStage(ctx, decor, frame) {
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, STAGE_COLOURS.skyTop);
  sky.addColorStop(0.55, STAGE_COLOURS.skyMid);
  sky.addColorStop(1, STAGE_COLOURS.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, FLOOR_Y + 2);

  // Low ember sun sinking behind the rooftops.
  ctx.fillStyle = '#ffb35c';
  ctx.beginPath();
  ctx.arc(640, 470, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 179, 92, 0.22)';
  ctx.beginPath();
  ctx.arc(640, 470, 118, 0, Math.PI * 2);
  ctx.fill();

  // Rooftop silhouettes, far and near.
  ctx.fillStyle = '#2c1c38';
  drawRoofline(ctx, 0, 452, [120, 210, 90, 260, 140, 190, 110, 240, 130]);
  ctx.fillStyle = '#3a2440';
  drawRoofline(ctx, -40, 496, [180, 150, 240, 130, 200, 170, 220, 160]);

  // Forge house on the right: chimney smoke, furnace glow, anvil.
  ctx.fillStyle = '#241527';
  ctx.fillRect(948, 286, 240, 210);
  ctx.fillRect(1040, 196, 52, 96);
  for (const puff of decor.smoke) {
    ctx.fillStyle = `rgba(210, 180, 200, ${Math.max(0.02, puff.alpha)})`;
    ctx.beginPath();
    ctx.arc(puff.x + Math.sin(frame / 46 + puff.y) * 8, puff.y, puff.size, 0, Math.PI * 2);
    ctx.fill();
  }
  const glow = 0.72 + Math.sin(frame / 22) * 0.12;
  ctx.fillStyle = `rgba(255, 122, 26, ${glow})`;
  ctx.beginPath();
  ctx.arc(1068, 448, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a0f1e';
  ctx.beginPath();
  ctx.arc(1068, 448, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.arc(1068, 452, 20, 0, Math.PI * 2);
  ctx.fill();
  // Anvil, left of the furnace.
  ctx.fillStyle = '#17101f';
  ctx.fillRect(872, 520, 64, 10);
  ctx.fillRect(896, 530, 16, 66);
  ctx.beginPath();
  ctx.moveTo(856, 520);
  ctx.lineTo(936, 512);
  ctx.lineTo(936, 522);
  ctx.lineTo(856, 528);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb35c';
  ctx.fillRect(872, 518, 64, 3);

  // Hanging lanterns on a wire across the yard.
  ctx.strokeStyle = 'rgba(20, 10, 26, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(60, 118);
  ctx.quadraticCurveTo(640, 168, 1220, 118);
  ctx.stroke();
  for (const lamp of decor.lanterns) {
    const sway = Math.sin(frame / 60 + lamp.sway) * 5;
    ctx.strokeStyle = 'rgba(20, 10, 26, 0.9)';
    ctx.beginPath();
    ctx.moveTo(lamp.x, lamp.y - 22);
    ctx.lineTo(lamp.x + sway, lamp.y);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 179, 92, 0.25)';
    ctx.beginPath();
    ctx.arc(lamp.x + sway, lamp.y + 10, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(lamp.x + sway, lamp.y + 10, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stone floor: far band, near band, perspective seams, centre glow.
  ctx.fillStyle = STAGE_COLOURS.groundFar;
  ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, 34);
  ctx.fillStyle = STAGE_COLOURS.groundNear;
  ctx.fillRect(0, FLOOR_Y + 34, VIEW_WIDTH, VIEW_HEIGHT - FLOOR_Y - 34);
  ctx.strokeStyle = 'rgba(255, 179, 92, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(VIEW_WIDTH, FLOOR_Y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i += 1) {
    const x = 80 + i * 140;
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 2);
    ctx.lineTo(x - 26, VIEW_HEIGHT);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 122, 26, 0.10)';
  ctx.beginPath();
  ctx.ellipse(640, FLOOR_Y + 40, 430, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Drifting embers rising from the yard.
  for (const ember of decor.embers) {
    const rise = (frame * ember.drift + ember.phase * 40) % 340;
    const y = FLOOR_Y - 8 - rise;
    const x = ember.x + Math.sin(frame / 40 + ember.phase) * 9 * ember.sway;
    const alpha = y < FLOOR_Y - 300 ? 0.25 : 0.85;
    ctx.fillStyle = `rgba(255, 179, 92, ${alpha})`;
    ctx.fillRect(x, y, ember.size, ember.size);
  }
}

function drawRoofline(ctx, startX, baseY, widths) {
  let x = startX;
  for (const w of widths) {
    ctx.fillRect(x, baseY - 64, w, 64);
    ctx.beginPath();
    ctx.moveTo(x - 6, baseY - 64);
    ctx.lineTo(x + w / 2, baseY - 96);
    ctx.lineTo(x + w + 6, baseY - 64);
    ctx.closePath();
    ctx.fill();
    x += w + 26;
  }
}
