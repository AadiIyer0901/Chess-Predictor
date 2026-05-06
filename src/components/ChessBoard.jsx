// Interactive chess board with custom square highlighting and prediction overlays

import React, { useMemo } from "react";
import { Chessboard } from "react-chessboard";

export default function ChessBoard({
  fen           = "start",
  onMove        = () => false,
  highlightFrom = null,
  highlightTo   = null,
}) {
  const customSquareStyles = useMemo(() => {
    const styles = {};

    if (highlightFrom) {
      styles[highlightFrom] = {
        background: "radial-gradient(circle at center, rgba(139,92,246,0.85) 30%, rgba(109,40,217,0.3) 60%, transparent 75%)",
        borderRadius: "4px",
      };
    }

    if (highlightTo) {
      styles[highlightTo] = {
        background: "radial-gradient(circle at center, rgba(250,204,21,0.7) 30%, rgba(245,158,11,0.25) 60%, transparent 75%)",
        boxShadow: "inset 0 0 0 2px rgba(250,204,21,0.8)",
        borderRadius: "4px",
      };
    }

    return styles;
  }, [highlightFrom, highlightTo]);

  return (
    <div
      className="rounded-2xl overflow-hidden board-glow ring-1"
      style={{
        width: "clamp(280px, 44vw, 500px)",
        ringColor: "rgba(109,40,217,0.2)",
      }}
    >
      <Chessboard
        position={fen}
        onPieceDrop={(src, tgt) => onMove(src, tgt)}
        customSquareStyles={customSquareStyles}
        customDarkSquareStyle={{ backgroundColor: "#2d1b69" }}
        customLightSquareStyle={{ backgroundColor: "#4c1d95" }}
        customBoardStyle={{
          borderRadius: "0px",
          boxShadow: "none",
        }}
        areArrowsAllowed
        animationDuration={180}
        boardOrientation="white"
      />
    </div>
  );
}
