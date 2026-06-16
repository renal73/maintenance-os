import React from "react";

interface GridBackgroundProps {
  className?: string;
  size?: number;
}

export function GridBackground({ className = "", size = 32 }: GridBackgroundProps) {
  return (
    <div className={`absolute inset-0 -z-10 pointer-events-none overflow-hidden ${className}`}>
      {/* Grid Pattern */}
      <div
        className="absolute inset-0 opacity-[0.08] dark:opacity-[0.04]"
        style={{
          backgroundImage: `
            linear-gradient(to right, var(--v-body) 1px, transparent 1px),
            linear-gradient(to bottom, var(--v-body) 1px, transparent 1px)
          `,
          backgroundSize: `${size}px ${size}px`,
        }}
      />
      {/* Radial Vignette Mask */}
      <div
        className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse at center, transparent 10%, var(--background) 90%)",
        }}
      />
    </div>
  );
}
