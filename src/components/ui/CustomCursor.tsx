"use client";

import React, { useEffect, useRef, useState } from "react";

export function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string>("");
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reduced) return;

    const el = cursorRef.current;
    if (!el) return;

    let mouseX = -100;
    let mouseY = -100;
    let curX = -100;
    let curY = -100;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      setVisible(true);

      const target = (e.target as HTMLElement | null)?.closest("[data-cursor]");
      if (target) {
        const txt = target.getAttribute("data-cursor") || "";
        setLabel(txt);
        setActive(true);
      } else {
        setLabel("");
        setActive(false);
      }
    };

    const onLeave = () => setVisible(false);

    const animate = () => {
      curX += (mouseX - curX) * 0.16;
      curY += (mouseY - curY) * 0.16;
      el.style.transform = `translate3d(${curX}px, ${curY}px, 0) translate(-50%, -50%)`;
      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[70] hidden items-center justify-center rounded-full border border-[#e8d4b4]/60 bg-[#0b0a0e]/85 text-[#f4f0e8] backdrop-blur-md transition-[width,height,opacity,background-color] duration-300 ease-out md:flex"
      style={{
        opacity: visible ? 1 : 0,
        width: active ? (label ? 92 : 44) : 14,
        height: active ? (label ? 92 : 44) : 14,
        backgroundColor: active
          ? label
            ? "rgba(201, 169, 126, 0.92)"
            : "rgba(201, 169, 126, 0.18)"
          : "rgba(232, 212, 180, 0.9)",
        color: label ? "#060608" : "#f4f0e8",
      }}
    >
      {label && (
        <span className="text-[11px] font-medium tracking-[0.04em]">{label}</span>
      )}
    </div>
  );
}
