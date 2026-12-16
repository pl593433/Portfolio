// All rates and probabilities are fractions. Volatility uses a population denominator.
export function movingAverage(values: number[], window: number) {
  if (!Number.isInteger(window) || window < 1)
    throw RangeError("Invalid window");
  return values.map((_, i) => {
    const sample = values.slice(Math.max(0, i - window + 1), i + 1);
    return sample.reduce((a, b) => a + b, 0) / sample.length;
  });
}
export function outcomes(p: number, gain: number, loss: number) {
  if (!(p >= 0 && p <= 1 && gain > 0 && loss > 0))
    throw RangeError("Invalid probability or magnitude");
  return {
    expected: p * gain - (1 - p) * loss,
    rewardPerRisk: gain / loss,
    breakEven: loss / (gain + loss),
  };
}
export function simulate(p: number, gain: number, loss: number, seed = 77) {
  outcomes(p, gain, loss);
  const bins = Array(21).fill(0) as number[];
  for (let trial = 0; trial < 1000; trial++) {
    let wins = 0;
    for (let i = 0; i < 20; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      if (seed / 4294967296 < p) wins++;
    }
    bins[wins]++;
  }
  return {
    bins,
    mean:
      bins.reduce(
        (sum, count, wins) => sum + count * (wins * gain - (20 - wins) * loss),
        0,
      ) / 1000,
  };
}
export function pathStats(returns: number[], window: number) {
  if (
    !returns.length ||
    returns.some((n) => !Number.isFinite(n) || n <= -1) ||
    window < 1 ||
    !Number.isInteger(window)
  )
    throw RangeError("Invalid returns");
  const equity = [100],
    drawdown = [0],
    volatility: number[] = [];
  let peak = 100;
  returns.forEach((v, i) => {
    const value = equity[i] * (1 + v);
    equity.push(value);
    peak = Math.max(peak, value);
    drawdown.push(100 * (1 - value / peak));
    const sample = returns.slice(Math.max(0, i - window + 1), i + 1);
    const mean = sample.reduce((a, b) => a + b) / sample.length;
    volatility.push(
      100 *
        Math.sqrt(
          sample.reduce((a, b) => a + (b - mean) ** 2, 0) / sample.length,
        ),
    );
  });
  return { equity, drawdown, volatility };
}
// Synthetic trend rule. Only past closes are used to decide the next interval.
export function experiment(prices: number[], window: number) {
  if (prices.length < 2 || prices.some((x) => !Number.isFinite(x) || x <= 0))
    throw RangeError("Invalid series");
  const avg = movingAverage(prices, window);
  const returns = prices.slice(1).map((p, i) => p / prices[i] - 1);
  return {
    series: pathStats(returns, window),
    strategy: pathStats(
      returns.map((r, i) => (i + 1 >= window && prices[i] > avg[i] ? r : 0)),
      window,
    ),
  };
}
const density = (x: number) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);
function normal(x: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const tail =
    density(x) *
    t *
    (0.31938153 +
      t *
        (-0.356563782 +
          t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x < 0 ? tail : 1 - tail;
}
// European call without dividends. One year per time unit.
export function call(
  spot: number,
  strike: number,
  years: number,
  sigma: number,
  rate: number,
) {
  if (
    ![spot, strike, years, sigma, rate].every(Number.isFinite) ||
    Math.min(spot, strike, years, sigma) <= 0
  )
    throw RangeError("Invalid model input");
  const root = Math.sqrt(years),
    d1 =
      (Math.log(spot / strike) + (rate + (sigma * sigma) / 2) * years) /
      (sigma * root),
    d2 = d1 - sigma * root;
  const discounted = strike * Math.exp(-rate * years);
  return {
    value: spot * normal(d1) - discounted * normal(d2),
    delta: normal(d1),
    gamma: density(d1) / (spot * sigma * root),
    vega: (spot * density(d1) * root) / 100,
    theta:
      ((-spot * density(d1) * sigma) / (2 * root) -
        rate * discounted * normal(d2)) /
      365,
    rho: (discounted * years * normal(d2)) / 100,
  };
}
export const payoff = (spot: number, strike: number) =>
  Math.max(0, spot - strike);
