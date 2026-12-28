"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "outline" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

interface MagneticButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  disabled?: boolean;
  external?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-[#d8b98a] via-[#efe0c6] to-[#c9a672] text-[#070709] font-semibold shadow-[0_12px_36px_-12px_rgba(216,185,138,0.65)] hover:shadow-[0_16px_44px_-10px_rgba(239,224,198,0.75)]",
  outline:
    "border border-gold/30 bg-white/[0.02] text-ink backdrop-blur-md hover:border-gold/70 hover:bg-gold/10",
  ghost: "text-ink/80 hover:text-gold-light hover:bg-white/[0.04]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-xs tracking-[0.14em]",
  md: "px-6 py-3.5 text-xs tracking-[0.16em]",
  lg: "px-8 py-4 text-xs tracking-[0.18em]",
};

export function MagneticButton({
  children,
  href,
  onClick,
  type = "button",
  variant = "primary",
  size = "md",
  className,
  disabled,
  external,
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    setOffset({ x: dx * 0.14, y: dy * 0.18 });
  };

  const handleLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  const innerClasses = cn(
    "group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-full uppercase transition-all duration-300 select-none cursor-pointer",
    variantClasses[variant],
    sizeClasses[size],
    disabled && "pointer-events-none opacity-45",
    className
  );

  const content = (
    <>
      {variant === "primary" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-700 group-hover:translate-x-full"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </>
  );

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="inline-block"
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: offset.x === 0 && offset.y === 0 ? "transform 0.5s cubic-bezier(0.22,1,0.36,1)" : "transform 0.12s linear",
      }}
    >
      {href ? (
        external ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className={innerClasses}>
            {content}
          </a>
        ) : (
          <Link href={href} className={innerClasses}>
            {content}
          </Link>
        )
      ) : (
        <button type={type} onClick={onClick} disabled={disabled} className={innerClasses}>
          {content}
        </button>
      )}
    </div>
  );
}
