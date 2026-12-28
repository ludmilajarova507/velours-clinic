import React from "react";
import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  index: string;
  title: React.ReactNode;
  description?: string;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeader({
  index,
  title,
  description,
  align = "left",
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "max-w-3xl",
        align === "center" && "mx-auto text-center",
        className
      )}
    >
      <div
        className={cn(
          "mb-5 inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.26em] text-gold",
          align === "center" && "justify-center"
        )}
      >
        <span className="inline-block h-px w-8 bg-gold/60" />
        <span>{index}</span>
      </div>
      <h2 className="font-display text-4xl font-normal leading-[1.04] tracking-[-0.01em] text-ink sm:text-5xl lg:text-6xl">
        {title}
      </h2>
      {description && (
        <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}
