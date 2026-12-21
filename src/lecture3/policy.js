/**
 * The training of 3.4 reduced to one number: how often the model reasons before it answers.
 * Every attempt picks a way to answer, succeeds with the rate measured in our runs, gets a reward
 * and nudges the number (REINFORCE with a running average as the baseline).
 */
import { rng } from './helpers.js';

export class Policy {
  /** rates: share of right answers {direct, think}; tokens: mean length {direct, think}. */
  constructor(rates, tokens, seed = 7) { this.rates = rates; this.tokens = tokens; this.seed = seed; this.reset(); }

  reset() { this.theta = -2.2; this.base = 0; this.steps = 0; this.rand = rng(this.seed); this.history = [this.p]; this.last = null; }

  get p() { return 1 / (1 + Math.exp(-this.theta)); }

  /** One step: sixteen attempts; cost is the price of a thousand tokens in right answers. */
  step(cost = 0, n = 16, lr = 0.35) {
    const p = this.p;
    let g = 0, right = 0, thought = 0, sum = 0;
    for (let i = 0; i < n; i++) {
      const way = this.rand() < p ? 'think' : 'direct';
      const ok = this.rand() < this.rates[way];
      const r = (ok ? 1 : 0) - cost * this.tokens[way] / 1000;
      if (ok) right++;
      if (way === 'think') thought++;
      sum += r;
      g += (r - this.base) * ((way === 'think' ? 1 : 0) - p);
    }
    this.theta = Math.max(-5, Math.min(5, this.theta + lr * g));
    this.base += 0.2 * (sum / n - this.base);
    this.steps++;
    this.history.push(this.p);
    this.last = { n, right, thought };
  }
}
