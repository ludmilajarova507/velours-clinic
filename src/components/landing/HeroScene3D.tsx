"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uScroll;

  // Smooth value noise & fbm domain warping for liquid obsidian silk
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / uResolution.xy;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    vec2 mouse = (uMouse - 0.5) * vec2(aspect, 1.0);
    float distMouse = length(p - mouse);
    vec2 warpMouse = (p - mouse) * exp(-distMouse * 2.4) * 0.24;

    float t = uTime * 0.14;
    vec2 q = vec2(
      fbm(p * 1.45 + vec2(0.0, t) + warpMouse),
      fbm(p * 1.45 + vec2(5.2, 1.3 - t * 0.8))
    );
    vec2 r = vec2(
      fbm(p * 1.85 + 2.4 * q + vec2(1.7, 9.2) + t * 0.35 + uScroll * 0.4),
      fbm(p * 1.85 + 2.4 * q + vec2(8.3, 2.8) - t * 0.25)
    );

    float f = fbm(p * 1.55 + 2.2 * r);

    // Architectural palette: obsidian stone, smoked bronze, warm champagne silk
    vec3 obsidian = vec3(0.024, 0.024, 0.032);
    vec3 stone = vec3(0.075, 0.068, 0.065);
    vec3 bronze = vec3(0.36, 0.27, 0.18);
    vec3 champagne = vec3(0.84, 0.72, 0.54);

    vec3 col = mix(obsidian, stone, smoothstep(0.18, 0.68, f));
    float silkBand = smoothstep(0.50, 0.78, f) * (1.0 - smoothstep(0.78, 0.96, f));
    float spec = pow(clamp(dot(q, r) * 0.95, 0.0, 1.0), 3.0);

    col = mix(col, bronze, silkBand * 0.62);
    col += champagne * (spec * 0.26 + silkBand * 0.14);

    // Soft spotlight biased toward top-right editorial composition
    float lightPool = exp(-length(p - vec2(0.38 * aspect, 0.18)) * 1.35);
    col += champagne * lightPool * 0.095;

    // Subtle film vignette
    float vig = 1.0 - smoothstep(0.45, 1.45, length(p));
    col *= mix(0.68, 1.0, vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function HeroScene3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      setFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;
    let isVisible = true;
    let isHidden = document.hidden;

    try {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
      });
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height);
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      const uniforms = {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
        uMouse: { value: new THREE.Vector2(0.62, 0.55) },
        uScroll: { value: 0 },
      };

      const geometry = new THREE.PlaneGeometry(2, 2);
      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms,
        depthWrite: false,
        depthTest: false,
      });

      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      const targetMouse = { x: 0.62, y: 0.55 };

      const onPointerMove = (e: PointerEvent) => {
        targetMouse.x = e.clientX / Math.max(window.innerWidth, 1);
        targetMouse.y = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
      };

      const onScroll = () => {
        uniforms.uScroll.value = Math.min(
          Math.max(window.scrollY / Math.max(window.innerHeight, 1), 0),
          1.5
        );
      };

      const onResize = () => {
        if (!renderer || !container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
        renderer.setPixelRatio(ratio);
        renderer.setSize(w, h);
        uniforms.uResolution.value.set(w * ratio, h * ratio);
      };

      const onVisibility = () => {
        isHidden = document.hidden;
      };

      const observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.01 }
      );
      observer.observe(container);

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onResize);
      document.addEventListener("visibilitychange", onVisibility);

      const clock = new THREE.Clock();
      const renderLoop = () => {
        rafId = requestAnimationFrame(renderLoop);
        if (!isVisible || isHidden || !renderer) return;
        uniforms.uTime.value = clock.getElapsedTime();
        uniforms.uMouse.value.x += (targetMouse.x - uniforms.uMouse.value.x) * 0.04;
        uniforms.uMouse.value.y += (targetMouse.y - uniforms.uMouse.value.y) * 0.04;
        renderer.render(scene, camera);
      };
      renderLoop();

      return () => {
        cancelAnimationFrame(rafId);
        observer.disconnect();
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onResize);
        document.removeEventListener("visibilitychange", onVisibility);
        geometry.dispose();
        material.dispose();
        if (renderer) {
          renderer.dispose();
          if (renderer.domElement.parentNode === container) {
            container.removeChild(renderer.domElement);
          }
        }
      };
    } catch {
      setFallback(true);
    }
  }, []);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_72%_32%,rgba(201,169,126,0.18),rgba(22,21,25,0.4)_45%,#060608_78%)]"
      />
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0"
    />
  );
}
