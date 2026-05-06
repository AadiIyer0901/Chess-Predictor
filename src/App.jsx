// Root application — full state management, CNN API integration, move history, and probability display

import React, { useState, useCallback, useEffect, useRef } from "react";
import axios from "axios";
import { Chess } from "chess.js";
import ChessBoard from "./components/ChessBoard";
import EloSlider from "./components/EloSlider";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

// ── Rank colour palette (gold → violet gradient) ───────────────────────────
const RANK_COLOURS = [
  { bar: "linear-gradient(90deg,#f59e0b,#f97316)", text: "#fbbf24" },
  { bar: "linear-gradient(90deg,#8b5cf6,#6d28d9)", text: "#a78bfa" },
  { bar: "linear-gradient(90deg,#6366f1,#4f46e5)", text: "#818cf8" },
  { bar: "linear-gradient(90deg,#3b82f6,#2563eb)", text: "#93c5fd" },
  { bar: "linear-gradient(90deg,#06b6d4,#0891b2)", text: "#67e8f9" },
];

// ── Probability bar ────────────────────────────────────────────────────────
function ProbBar({ candidate, rank, isActive, onClick }) {
  const pct    = `${(candidate.probability * 100).toFixed(1)}%`;
  const width  = `${Math.max(4, Math.round(candidate.probability * 100))}%`;
  const colour = RANK_COLOURS[Math.min(rank, RANK_COLOURS.length - 1)];

  return (
    <button
      onClick={() => onClick(candidate)}
      className={`w-full text-left rounded-2xl p-3.5 border transition-all duration-200 glass-hover ${
        isActive ? "card-active" : "glass"
      }`}
      style={{ animationDelay: `${rank * 60}ms` }}
    >
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2.5">
          {/* Rank badge */}
          <span
            className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
            style={{
              background: isActive ? colour.bar : "rgba(255,255,255,0.06)",
              color: isActive ? "#fff" : "#6b7280",
              boxShadow: isActive ? `0 0 10px rgba(139,92,246,0.4)` : "none",
            }}
          >
            {rank + 1}
          </span>
          {/* SAN */}
          <span className="font-mono font-bold text-white tracking-wider text-base">
            {candidate.san}
          </span>
          {/* UCI */}
          <span className="text-[11px] text-gray-600 font-mono hidden sm:inline">
            {candidate.move}
          </span>
        </div>
        <span
          className="text-sm font-bold tabular-nums font-mono"
          style={{ color: colour.text }}
        >
          {pct}
        </span>
      </div>

      {/* Bar */}
      <div className="h-1.5 bg-white/[0.05] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full prob-bar"
          style={{ width, background: colour.bar }}
        />
      </div>
    </button>
  );
}

// ── Skeleton loader ────────────────────────────────────────────────────────
function ProbBarSkeleton() {
  return (
    <div className="rounded-2xl p-3.5 glass">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-5 h-5 rounded-full shimmer" />
          <div className="w-12 h-4 rounded shimmer" />
        </div>
        <div className="w-10 h-4 rounded shimmer" />
      </div>
      <div className="h-1.5 rounded-full shimmer" />
    </div>
  );
}

// ── Status badge ───────────────────────────────────────────────────────────
function StatusBadge({ game }) {
  if (!game.isGameOver()) return null;

  let label = "Game Over";
  if (game.isCheckmate())
    label = `Checkmate — ${game.turn() === "w" ? "Black" : "White"} wins`;
  else if (game.isStalemate()) label = "Draw — Stalemate";
  else if (game.isInsufficientMaterial()) label = "Draw — Insufficient material";
  else if (game.isThreefoldRepetition()) label = "Draw — Threefold repetition";
  else if (game.isDraw()) label = "Draw";

  return (
    <div className="rounded-xl px-4 py-2.5 text-sm font-semibold text-center fade-in"
      style={{
        background: "linear-gradient(135deg, rgba(234,179,8,0.15), rgba(245,158,11,0.08))",
        border: "1px solid rgba(234,179,8,0.3)",
        color: "#fbbf24",
      }}
    >
      {label}
    </div>
  );
}

// ── Move history pill ──────────────────────────────────────────────────────
function MovePill({ san, index }) {
  const isWhite = index % 2 === 0;
  return (
    <span
      className="font-mono text-xs rounded-lg px-2 py-1 inline-flex items-center gap-1 slide-in"
      style={{
        animationDelay: `${Math.min(index, 10) * 30}ms`,
        background: isWhite
          ? "rgba(167,139,250,0.12)"
          : "rgba(255,255,255,0.05)",
        border: isWhite
          ? "1px solid rgba(139,92,246,0.25)"
          : "1px solid rgba(255,255,255,0.07)",
        color: isWhite ? "#c4b5fd" : "#9ca3af",
      }}
    >
      {isWhite && (
        <span style={{ color: "#6d28d9", marginRight: 2 }}>
          {Math.floor(index / 2) + 1}.
        </span>
      )}
      {san}
    </span>
  );
}

// ── Main App ───────────────────────────────────────────────────────────────
export default function App() {
  const [game,       setGame]       = useState(new Chess());
  const [fen,        setFen]        = useState(() => new Chess().fen());
  const [elo,        setElo]        = useState(1500);
  const [loading,    setLoading]    = useState(false);
  const [candidates, setCandidates] = useState([]);
  const [error,      setError]      = useState(null);
  const [history,    setHistory]    = useState([]);
  const [activeIdx,  setActiveIdx]  = useState(0);

  const abortRef = useRef(null);

  const highlightFrom = candidates[activeIdx]?.from_square ?? null;
  const highlightTo   = candidates[activeIdx]?.to_square   ?? null;

  // Fetch predictions whenever FEN or Elo changes
  useEffect(() => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    async function fetchPrediction() {
      setLoading(true);
      setError(null);
      try {
        const { data } = await axios.post(
          `${API_BASE}/predict`,
          { fen, elo, top_k: 5 },
          { signal: abortRef.current.signal }
        );
        setCandidates(data.candidates ?? []);
        setActiveIdx(0);
      } catch (err) {
        if (!axios.isCancel(err)) {
          setCandidates([]);
          setError(
            err?.response?.data?.detail ??
            "Backend unreachable. Is the server running?"
          );
        }
      } finally {
        setLoading(false);
      }
    }

    fetchPrediction();
  }, [fen, elo]);

  const handleMove = useCallback(
    (sourceSquare, targetSquare) => {
      const clone  = new Chess(game.fen());
      const result = clone.move({ from: sourceSquare, to: targetSquare, promotion: "q" });
      if (!result) return false;
      setGame(clone);
      setFen(clone.fen());
      setHistory((h) => [...h, result.san]);
      return true;
    },
    [game]
  );

  const handleCandidateClick = (candidate) => {
    const idx = candidates.findIndex((c) => c.move === candidate.move);
    setActiveIdx(idx >= 0 ? idx : 0);
  };

  const handleUndo = () => {
    const clone = new Chess(game.fen());
    clone.undo();
    setGame(clone);
    setFen(clone.fen());
    setHistory((h) => h.slice(0, -1));
  };

  const handleReset = () => {
    const fresh = new Chess();
    setGame(fresh);
    setFen(fresh.fen());
    setHistory([]);
    setCandidates([]);
    setError(null);
    setActiveIdx(0);
  };

  const isGameOver = game.isGameOver();

  return (
    <div className="min-h-screen flex flex-col">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header
        className="flex items-center gap-4 px-5 py-3 sticky top-0 z-20"
        style={{
          background: "rgba(7,7,15,0.8)",
          backdropFilter: "blur(16px)",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        {/* Logo */}
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black text-xl select-none shrink-0"
          style={{
            background: "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)",
            boxShadow: "0 0 20px rgba(109,40,217,0.5)",
          }}
        >
          ♟
        </div>

        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-bold text-white leading-tight truncate">
            Human-Centric Chess Predictor
          </h1>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Elo-conditioned move prediction · Maia-style CNN
          </p>
        </div>

        {/* Live indicator */}
        <div className="hidden sm:flex items-center gap-1.5 chip"
          style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.25)", color: "#4ade80" }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 pulse-dot" />
          Live
        </div>

        {/* Controls */}
        <div className="flex gap-2 shrink-0">
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.08)",
              color: "#d1d5db",
            }}
            onMouseEnter={e => !e.currentTarget.disabled && (e.currentTarget.style.background = "rgba(255,255,255,0.09)")}
            onMouseLeave={e => !e.currentTarget.disabled && (e.currentTarget.style.background = "rgba(255,255,255,0.05)")}
          >
            ↩ Undo
          </button>
          <button
            onClick={handleReset}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150"
            style={{
              background: "rgba(109,40,217,0.2)",
              border: "1px solid rgba(139,92,246,0.3)",
              color: "#c4b5fd",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "rgba(109,40,217,0.35)")}
            onMouseLeave={e => (e.currentTarget.style.background = "rgba(109,40,217,0.2)")}
          >
            Reset
          </button>
        </div>
      </header>

      {/* ── Main layout ────────────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden">

        {/* Board column */}
        <section
          className="flex flex-col items-center justify-center p-6 lg:p-10 gap-5 lg:flex-shrink-0"
          style={{ borderRight: "1px solid rgba(255,255,255,0.05)" }}
        >
          <ChessBoard
            fen={fen}
            onMove={handleMove}
            highlightFrom={highlightFrom}
            highlightTo={highlightTo}
          />
          <StatusBadge game={game} />
        </section>

        {/* Right panel */}
        <section className="flex flex-col gap-4 p-4 lg:p-6 flex-1 overflow-y-auto">

          {/* Elo slider */}
          <EloSlider value={elo} onChange={setElo} />

          {/* Predictions panel */}
          <div
            className="rounded-2xl p-4 flex flex-col gap-3"
            style={{
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            {/* Panel header */}
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-200 text-sm">
                Predicted Moves
                {!loading && candidates.length > 0 && (
                  <span className="ml-2 chip"
                    style={{ background: "rgba(139,92,246,0.15)", border: "1px solid rgba(139,92,246,0.3)", color: "#a78bfa" }}
                  >
                    top {candidates.length}
                  </span>
                )}
              </h2>
              {loading && (
                <span className="flex items-center gap-1.5 text-xs"
                  style={{ color: "#a78bfa" }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-violet-400 pulse-dot" />
                  Predicting…
                </span>
              )}
            </div>

            {/* Error state */}
            {error && !loading && (
              <div
                className="rounded-xl px-3 py-3 text-xs leading-relaxed fade-in"
                style={{
                  background: "rgba(239,68,68,0.08)",
                  border: "1px solid rgba(239,68,68,0.25)",
                  color: "#fca5a5",
                }}
              >
                ⚠ {error}
              </div>
            )}

            {/* Loading skeletons */}
            {loading && (
              <div className="flex flex-col gap-2">
                {[0, 1, 2, 3, 4].map(i => <ProbBarSkeleton key={i} />)}
              </div>
            )}

            {/* Empty state */}
            {!loading && !error && candidates.length === 0 && (
              <p className="text-gray-600 text-sm py-2">No predictions yet.</p>
            )}

            {/* Candidates */}
            {!loading && (
              <div className="flex flex-col gap-2">
                {candidates.map((c, i) => (
                  <ProbBar
                    key={c.move}
                    candidate={c}
                    rank={i}
                    isActive={i === activeIdx}
                    onClick={handleCandidateClick}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Move history */}
          {history.length > 0 && (
            <div
              className="rounded-2xl p-4 fade-in"
              style={{
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-gray-200 text-sm">Move History</h2>
                <span className="text-[11px] text-gray-600 font-mono">
                  {Math.ceil(history.length / 2)} moves
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {history.map((san, i) => (
                  <MovePill key={i} san={san} index={i} />
                ))}
              </div>
            </div>
          )}

        </section>
      </main>
    </div>
  );
}
