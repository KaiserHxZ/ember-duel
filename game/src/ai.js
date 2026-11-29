// A simple CPU opponent for Ember Duel. One job: drive player 2 when the
// human picks "P2: CPU" on the select screen — walk into range, strike,
// block sometimes, jump now and then — using the same seeded randomness
// as the rest of the game, so CPU fights replay the same way per seed.
// The CPU never reads the human's inputs; it only sees positions.

import { emptyControl } from './input.js';

export function createCpuBrain(seedRandom) {
  return {
    random: seedRandom,
    thinkFrame: 0,
    plan: 'approach',
    planUntil: 0,
    blockUntil: 0,
    struck: false,
    decide(me, foe, frame) {
      const control = emptyControl();
      if (frame >= this.planUntil) {
        const roll = this.random();
        const gap = Math.abs(me.x - foe.x);
        this.struck = false;
        if (foe.moveId !== null && roll < 0.45) {
          this.plan = 'block';
          this.planUntil = frame + 14 + Math.floor(this.random() * 18);
        } else if (roll < 0.1) {
          this.plan = 'block';
          this.planUntil = frame + 12 + Math.floor(this.random() * 14);
        } else if (gap > 130) {
          this.plan = 'approach';
          this.planUntil = frame + 20 + Math.floor(this.random() * 30);
        } else if (gap > 70) {
          this.plan = roll < 0.6 ? 'approach' : 'strike';
          this.planUntil = frame + 10 + Math.floor(this.random() * 14);
        } else {
          this.plan = roll < 0.72 ? 'strike' : 'retreat';
          this.planUntil = frame + 8 + Math.floor(this.random() * 16);
        }
        if (this.random() < 0.08) {
          this.plan = 'jump';
          this.planUntil = frame + 18;
        }
      }
      const toward = me.x < foe.x ? 'right' : 'left';
      const away = toward === 'right' ? 'left' : 'right';
      if (this.plan === 'approach') control[toward] = true;
      if (this.plan === 'retreat') control[away] = true;
      if (this.plan === 'block') control.block = true;
      if (this.plan === 'jump') {
        control[toward] = true;
        control.jump = true;
      }
      if (this.plan === 'strike' && !this.struck) {
        this.struck = true;
        const gap = Math.abs(me.x - foe.x);
        const roll = this.random();
        if (gap > 110 && roll < 0.5) control.move = 'special';
        else if (gap > 60 && roll < 0.55) control.move = 'kick';
        else if (roll < 0.4) control.move = 'jab';
        else if (roll < 0.7) control.move = 'heavy';
        else if (roll < 0.85) control.move = 'throw';
        else control.move = 'special';
        control.moveEdge = true;
      }
      this.thinkFrame = frame;
      return control;
    },
  };
}
