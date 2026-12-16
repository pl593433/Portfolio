"use client";
import { useState } from "react";
import { call, experiment, outcomes, payoff, simulate } from "@/lib/math";
import { Chart } from "./Explore";

function Plot({
  title,
  values,
  bars = false,
}: {
  title: string;
  values: number[];
  bars?: boolean;
}) {
  const lo = Math.min(...values, 0),
    hi = Math.max(...values),
    y = (v: number) => 148 - ((v - lo) / (hi - lo || 1)) * 136;
  const points = values.map((n, i) => [
    10 + (580 * i) / (values.length - 1),
    y(n),
  ]);
  return (
    <div className="plot">
      <strong>{title}</strong>
      <svg
        viewBox="0 0 600 160"
        role="img"
        aria-label={
          title +
          " from " +
          Math.min(...values).toFixed(2) +
          " to " +
          hi.toFixed(2)
        }
      >
        {[12, 80, 148].map((row) => (
          <path key={row} stroke="#343434" d={"M0 " + row + "h600"} />
        ))}
        {bars ? (
          points.map(([x, v], i) => (
            <rect
              key={i}
              x={x - 9}
              y={v}
              width="18"
              height={148 - v}
              fill={values[i] === hi ? "#ff5252" : "#ddd"}
            />
          ))
        ) : (
          <polyline
            points={points.map((p) => p.join(",")).join(" ")}
            stroke="#ff615b"
            strokeWidth="3"
            fill="none"
          />
        )}
      </svg>
      <details>
        <summary>Values in sequence</summary>
        {values.map((n) => n.toFixed(2)).join(" · ")}
      </details>
    </div>
  );
}
type Inputs = Record<string, [number, number, number, number]>;
const models: Record<string, Inputs> = {
  Probability: {
    "Win probability (%)": [50, 0, 100, 1],
    Gain: [2, 0.1, 50, 0.1],
    Loss: [1, 0.1, 50, 0.1],
  },
  Volatility: { "Trailing window": [5, 2, 24, 1], "Swing size": [6, 1, 15, 1] },
  Options: {
    Spot: [100, 10, 300, 1],
    Strike: [100, 10, 300, 1],
    Days: [365, 1, 730, 1],
    "Volatility (%)": [20, 1, 100, 1],
    "Rate (%)": [5, 0, 15, 0.25],
  },
};
function Result({ tab, inputs }: { tab: string; inputs: number[] }) {
  const [x, y, z, s, r] = inputs;
  if (tab === "Probability") {
    const stats = outcomes(x / 100, y, z),
      mc = simulate(x / 100, y, z);
    return (
      <>
        <p>
          Expected value = p × gain − (1 − p) × loss. Each trial has 20
          independent outcomes. A fixed seed makes comparisons repeatable.
        </p>
        <dl>
          <dt>Expected value per step</dt>
          <dd>{stats.expected.toFixed(2)}</dd>
          <dt>Risk to reward</dt>
          <dd>1 to {stats.rewardPerRisk.toFixed(2)}</dd>
          <dt>Break-even probability</dt>
          <dd>{(100 * stats.breakEven).toFixed(1)}%</dd>
          <dt>Mean total across 1,000 trials</dt>
          <dd>{mc.mean.toFixed(2)}</dd>
        </dl>
        <Plot
          title="Monte Carlo · frequency by wins, 0 to 20"
          values={mc.bins}
          bars
        />
      </>
    );
  }
  if (tab === "Volatility") {
    const prices = Array.from(
      { length: 60 },
      (_, i) =>
        100 +
        y *
          (Math.sin(i / 4) + Math.cos(i * 0.85) * 0.42 + (i === 35 ? 1.8 : 0)),
    );
    const { series, strategy } = experiment(prices, x);
    return (
      <>
        <p>
          60 synthetic closes. The example holds for one interval when the
          previous close exceeds its trailing mean after warm-up. Otherwise the
          return is zero. No fees or slippage.
        </p>
        <Plot
          title="Rolling population standard deviation of returns (%)"
          values={series.volatility}
        />
        <Plot
          title="Illustrative backtest · indexed from 100"
          values={strategy.equity}
        />
        <Plot
          title={
            "Peak-to-trough drawdown · max " +
            Math.max(...strategy.drawdown).toFixed(2) +
            "%"
          }
          values={strategy.drawdown}
        />
      </>
    );
  }
  const c = call(x, y, z / 365, s / 100, r / 100);
  return (
    <>
      <p>
        European call, Black–Scholes model. Constant volatility and rate, no
        dividends. Theta is per calendar day. Vega and rho use one percentage
        point.
      </p>
      <dl>
        {Object.entries(c).map(([key, v]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{v.toFixed(4)}</dd>
          </div>
        ))}
      </dl>
      <Plot
        title="Expiry payoff before premium · spot 0 to 400 in steps of 5"
        values={Array.from({ length: 81 }, (_, i) => payoff(i * 5, y))}
      />
    </>
  );
}
function Controls({ tab }: { tab: string }) {
  const config = Object.entries(models[tab]);
  const [inputs, set] = useState(() => config.map(([, v]) => v[0]));
  return (
    <div className="labGrid">
      <div>
        {config.map(([label, [, min, max, step]], i) => (
          <label key={label}>
            {label} <output>{inputs[i]}</output>
            <input
              aria-label={label}
              type="range"
              value={inputs[i]}
              min={min}
              max={max}
              step={step}
              onChange={(e) =>
                set(
                  inputs.map((n, j) => (j === i ? Number(e.target.value) : n)),
                )
              }
            />
          </label>
        ))}
      </div>
      <div>
        <Result tab={tab} inputs={inputs} />
      </div>
    </div>
  );
}
export function Lab() {
  const [tab, set] = useState("Moving average");
  return (
    <section className="lab">
      <div className="eyebrow mono">Interactive lab · Synthetic inputs</div>
      <h2>Change one assumption.</h2>
      <div className="tabs">
        {["Moving average", ...Object.keys(models)].map((name) => (
          <button
            key={name}
            aria-pressed={tab === name}
            onClick={() => set(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {tab === "Moving average" ? <Chart /> : <Controls key={tab} tab={tab} />}
      <p>
        Educational models only. These results do not predict future returns.
      </p>
    </section>
  );
}
