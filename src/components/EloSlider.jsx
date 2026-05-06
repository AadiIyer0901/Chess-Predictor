// Elo rating range slider — controls the simulated human player's strength

import React from "react";

const ELO_MIN = 500;
const ELO_MAX = 3000;

const TIERS = [
  { max: 800,  label: "Beginner",    color: "#6b7280", emoji: "🟤" },
  { max: 1200, label: "Casual",      color: "#22c55e", emoji: "🟢" },
  { max: 1700, label: "Club Player", color: "#3b82f6", emoji: "🔵" },
  { max: 2100, label: "Expert",      color: "#8b5cf6", emoji: "🟣" },
  { max: 2400, label: "Master",      color: "#f59e0b", emoji: "🟡" },
  { max: 9999, label: "Grandmaster", color: "#ef4444", emoji: "🔴" },
];

const MARKERS = [
  { value: 500,  label: "500"  },
  { value: 1000, label: "1000" },
  { value: 1500, label: "1500" },
  { value: 2000, label: "2000" },
  { value: 2500, label: "2500" },
  { value: 3000, label: "3000" },
];

function getTier(elo) {
  return TIERS.find(t => elo < t.max) ?? TIERS[TIERS.length - 1];
}

export default function EloSlider({ value = 1500, onChange = () => {} }) {
  const pct  = ((value - ELO_MIN) / (ELO_MAX - ELO_MIN)) * 100;
  const tier = getTier(value);

  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-4"
      style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-gray-200 text-sm leading-tight">
            Simulated Player Elo
          </h2>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="text-xs">{tier.emoji}</span>
            <span className="text-xs font-medium" style={{ color: tier.color }}>
              {tier.label}
            </span>
          </div>
        </div>

        {/* Big Elo number */}
        <div className="text-right">
          <span
            className="text-3xl font-black tabular-nums leading-none"
            style={{
              background: `linear-gradient(135deg, ${tier.color}, ${tier.color}88)`,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              filter: `drop-shadow(0 0 12px ${tier.color}55)`,
            }}
          >
            {value.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Slider */}
      <input
        id="elo-slider"
        type="range"
        min={ELO_MIN}
        max={ELO_MAX}
        step={25}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        style={{
          background: `linear-gradient(to right, ${tier.color} ${pct}%, rgba(255,255,255,0.08) ${pct}%)`,
        }}
        aria-label="Elo rating slider"
      />

      {/* Markers */}
      <div className="flex justify-between px-0.5 select-none">
        {MARKERS.map(({ value: v, label }) => (
          <div key={v} className="flex flex-col items-center gap-0.5">
            <div
              className="w-px h-2 rounded-full"
              style={{ background: value >= v ? tier.color : "rgba(255,255,255,0.12)" }}
            />
            <span
              className="text-[10px] font-mono"
              style={{ color: value >= v ? "#9ca3af" : "#374151" }}
            >
              {label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
