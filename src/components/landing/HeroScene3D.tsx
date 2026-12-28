"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export function HeroScene3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    let rafId = 0;
    let isVisible = true;
    let isHidden = document.hidden;

    try {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x000000, 0);
      container.appendChild(renderer.domElement);

      scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
      camera.position.set(0, 0.15, 7.6);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();

      // Lighting
      const keyLight = new THREE.DirectionalLight(0xffe7c2, 2.2);
      keyLight.position.set(4, 5, 6);
      scene.add(keyLight);

      const rimLight = new THREE.PointLight(0xd8b98a, 18, 22);
      rimLight.position.set(-4.5, 2.2, 2.5);
      scene.add(rimLight);

      const coolRim = new THREE.PointLight(0x9fb5d9, 8, 20);
      coolRim.position.set(5, -2.5, -2);
      scene.add(coolRim);

      const rootGroup = new THREE.Group();
      rootGroup.position.set(1.65, 0.05, 0);
      scene.add(rootGroup);

      // Sculptural champagne-gold TorusKnot
      const knotGeo = new THREE.TorusKnotGeometry(1.12, 0.31, 220, 40, 2, 3);
      const knotMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#d8b98a"),
        metalness: 0.88,
        roughness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.12,
        iridescence: 0.42,
        iridescenceIOR: 1.35,
        reflectivity: 0.95,
      });
      const knotMesh = new THREE.Mesh(knotGeo, knotMat);
      rootGroup.add(knotMesh);

      // Inner dark obsidian refractive core
      const coreGeo = new THREE.SphereGeometry(0.62, 64, 64);
      const coreMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#141216"),
        metalness: 0.25,
        roughness: 0.08,
        clearcoat: 1.0,
        transmission: 0.35,
        thickness: 1.2,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      rootGroup.add(coreMesh);

      // Delicate orbital champagne rings
      const ringGeo1 = new THREE.TorusGeometry(2.12, 0.012, 16, 160);
      const ringMat1 = new THREE.MeshStandardMaterial({
        color: new THREE.Color("#efe0c6"),
        metalness: 0.95,
        roughness: 0.2,
        transparent: true,
        opacity: 0.45,
      });
      const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
      ring1.rotation.x = Math.PI * 0.36;
      ring1.rotation.y = Math.PI * 0.12;
      rootGroup.add(ring1);

      const ringGeo2 = new THREE.TorusGeometry(2.58, 0.008, 16, 160);
      const ringMat2 = new THREE.MeshStandardMaterial({
        color: new THREE.Color("#d8b98a"),
        metalness: 0.9,
        roughness: 0.28,
        transparent: true,
        opacity: 0.26,
      });
      const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
      ring2.rotation.x = Math.PI * 0.6;
      ring2.rotation.z = -Math.PI * 0.22;
      rootGroup.add(ring2);

      // Subtle floating gold dust particles
      const particleCount = 150;
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        const radius = 2.0 + Math.random() * 4.4;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
        positions[i * 3 + 2] = radius * Math.cos(phi) - 1.2;
      }
      const particlesGeo = new THREE.BufferGeometry();
      particlesGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const particlesMat = new THREE.PointsMaterial({
        color: new THREE.Color("#efe0c6"),
        size: 0.028,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const particles = new THREE.Points(particlesGeo, particlesMat);
      scene.add(particles);

      const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
      let scrollProgress = 0;

      const applyLayoutOffset = () => {
        const w = container.clientWidth || window.innerWidth;
        if (w < 1024) {
          rootGroup.position.x = 0;
          rootGroup.position.y = 0.2;
          rootGroup.scale.setScalar(0.8);
        } else {
          rootGroup.position.x = 1.75;
          rootGroup.position.y = 0.02;
          rootGroup.scale.setScalar(1.0);
        }
      };
      applyLayoutOffset();

      const onPointerMove = (e: PointerEvent) => {
        pointer.targetX = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
      };

      const onScroll = () => {
        const max = Math.max(window.innerHeight, 1);
        scrollProgress = Math.min(Math.max(window.scrollY / max, 0), 1.5);
      };

      const onResize = () => {
        if (!renderer || !container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        applyLayoutOffset();
      };

      const onVisibilityChange = () => {
        isHidden = document.hidden;
      };

      const observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.02 }
      );
      observer.observe(container);

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onResize);
      document.addEventListener("visibilitychange", onVisibilityChange);

      const clock = new THREE.Clock();

      const renderLoop = () => {
        rafId = requestAnimationFrame(renderLoop);
        if (!isVisible || isHidden || !renderer || !scene) return;

        const elapsed = clock.getElapsedTime();
        pointer.x += (pointer.targetX - pointer.x) * 0.045;
        pointer.y += (pointer.targetY - pointer.y) * 0.045;

        knotMesh.rotation.x = elapsed * 0.14 + pointer.y * 0.34 + scrollProgress * 0.55;
        knotMesh.rotation.y = elapsed * 0.2 + pointer.x * 0.42;

        ring1.rotation.z = elapsed * 0.08 + pointer.x * 0.2;
        ring2.rotation.y = -elapsed * 0.06 + pointer.y * 0.22;

        rootGroup.position.y =
          (container.clientWidth < 1024 ? 0.2 : 0.02) +
          Math.sin(elapsed * 0.65) * 0.12 -
          scrollProgress * 0.65;

        particles.rotation.y = elapsed * 0.025 + pointer.x * 0.08;
        particles.rotation.x = pointer.y * 0.05;

        camera.position.x = pointer.x * 0.25;
        camera.position.y = 0.15 + pointer.y * 0.18;
        camera.lookAt(container.clientWidth < 1024 ? 0 : 0.4, 0, 0);

        renderer.render(scene, camera);
      };
      renderLoop();

      return () => {
        cancelAnimationFrame(rafId);
        observer.disconnect();
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onResize);
        document.removeEventListener("visibilitychange", onVisibilityChange);

        knotGeo.dispose();
        knotMat.dispose();
        coreGeo.dispose();
        coreMat.dispose();
        ringGeo1.dispose();
        ringMat1.dispose();
        ringGeo2.dispose();
        ringMat2.dispose();
        particlesGeo.dispose();
        particlesMat.dispose();
        envTarget?.dispose();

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
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute right-[8%] top-[18%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle_at_35%_35%,rgba(239,224,198,0.38),rgba(216,185,138,0.16)_42%,transparent_72%)] blur-2xl" />
        <div className="absolute right-[14%] top-[24%] h-[320px] w-[320px] rounded-full border border-gold/25" />
        <div className="absolute right-[10%] top-[20%] h-[400px] w-[400px] rounded-full border border-gold/12" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 opacity-95"
    />
  );
}
