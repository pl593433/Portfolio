import assert from "node:assert/strict";
import {
  call,
  experiment,
  movingAverage,
  outcomes,
  pathStats,
  payoff,
  simulate,
} from "../lib/math.ts";
assert.deepEqual(movingAverage([1, 3, 5], 2), [1, 2, 4]);
assert.equal(outcomes(0.5, 3, 1).expected, 1);
assert.equal(outcomes(0.5, 3, 1).breakEven, 0.25);
assert.equal(simulate(1, 2, 1).bins[20], 1000);
assert.equal(simulate(0, 2, 1).mean, -20);
assert.deepEqual(simulate(0.5, 2, 1), simulate(0.5, 2, 1));
assert.equal(
  simulate(0.5, 2, 1).bins.reduce((a, b) => a + b),
  1000,
);
const stats = pathStats([0.25, -0.2], 2);
const near = (x, y) => assert(Math.abs(x - y) < 0.0001);
near(stats.drawdown[2], 20);
near(stats.volatility[1], 22.5);
near(experiment([100, 110, 99], 2).strategy.equity[2], 90);
const c = call(100, 100, 1, 0.2, 0.05);
near(c.value, 10.45058);
near(c.delta, 0.63683);
near(c.gamma, 0.01876);
near(c.vega, 0.37524);
near(c.rho, 0.53232);
near(c.theta, -0.01757);
assert.equal(payoff(110, 100), 10);
assert.equal(payoff(90, 100), 0);
assert.throws(() => call(1, 1, 0, 1, 0));
assert.throws(() => outcomes(2, 1, 1));
assert.throws(() => movingAverage([1], 0));
console.log("Deterministic lab checks passed");
