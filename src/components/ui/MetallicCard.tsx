"use client";

import React, { useCallback, type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface MetallicCardProps extends HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
}

export function MetallicCard({ children, className, onMouseMove, ...props }: MetallicCardProps) {
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
      onMouseMove?.(e);
    },
    [onMouseMove]
  );

  return (
    <div
      className={cn("metallic-card rounded-2xl", className)}
      onMouseMove={handleMouseMove}
      {...props}
    >
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
