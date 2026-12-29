import React, { useEffect, useRef } from 'react';
import { SceneMode } from '../types';

interface Scene3DCanvasProps {
  sceneMode: SceneMode;
}

export const Scene3DCanvas: React.FC<Scene3DCanvasProps> = ({ sceneMode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let timerId: number | null = null;
    let isDisposed = false;
    let isPaused = false;
    let width = 0;
    let height = 0;

    let isSoftwareRenderer = false;
    try {
      const probe = document.createElement('canvas').getContext('webgl');
      if (!probe) {
        isSoftwareRenderer = true;
      } else {
        const dbg = probe.getExtension('WEBGL_debug_renderer_info');
        const rendererName = dbg ? String(probe.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
        isSoftwareRenderer = !rendererName || /swiftshader|llvmpipe|software|mesa|angle/i.test(rendererName) && !/nvidia|amd|radeon|apple|intel|adreno|mali/i.test(rendererName);
      }
    } catch {
      isSoftwareRenderer = true;
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25); // Capped DPR for smooth fps & low battery
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
    };

    resize();
    window.addEventListener('resize', resize);

    const motionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    isPaused = document.hidden || Boolean(motionQuery?.matches);

    const updatePauseState = () => {
      isPaused = document.hidden || Boolean(motionQuery?.matches);
      if (!isPaused) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', updatePauseState);
    if (motionQuery?.addEventListener) {
      motionQuery.addEventListener('change', updatePauseState);
    }

    // ==========================================
    // SCENE 1: COSMIC GALAXY
    // ==========================================
    const GALAXY_STARS = 180;
    const galaxyStars: Array<{
      dist: number;
      angle: number;
      speed: number;
      yOffset: number;
      color: string;
      size: number;
      twinkleSpeed: number;
      twinklePhase: number;
    }> = [];

    const starColorsDark = ['#38bdf8', '#818cf8', '#c084fc', '#fde047', '#e2e8f0', '#34d399'];

    for (let i = 0; i < GALAXY_STARS; i++) {
      const arm = i % 4;
      const dist = Math.pow(Math.random(), 0.7) * 360 + 20;
      const angle = (arm * Math.PI) / 2 + dist * 0.018 + (Math.random() - 0.5) * 0.45;
      galaxyStars.push({
        dist,
        angle,
        speed: 0.0025 + (1 / (dist + 50)) * 0.35,
        yOffset: (Math.random() - 0.5) * (dist * 0.22 + 15),
        color: starColorsDark[i % starColorsDark.length],
        size: Math.random() * 2 + 0.7,
        twinkleSpeed: Math.random() * 1.8 + 0.8,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }

    const planets = [
      { r: 230, speed: 0.006, angle: 0.4, size: 6.5, color: '#38bdf8', ring: true },
      { r: 360, speed: 0.0035, angle: 2.5, size: 8.5, color: '#d97706', ring: false },
    ];

    // ==========================================
    // SCENE 2: FALLING EMERALD & GOLD LEAVES
    // ==========================================
    const NUM_LEAVES = 34;
    const leaves: Array<{
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      rotX: number;
      rotY: number;
      rotZ: number;
      vRotX: number;
      vRotY: number;
      vRotZ: number;
      size: number;
      colorFront: string;
      colorBack: string;
      veinColor: string;
    }> = [];

    // Strictly Emerald & Gold Leaves palette with soft natural glare
    const leafPalettes = [
      { front: '#10b981', back: '#047857', vein: '#064e3b' },
      { front: '#34d399', back: '#059669', vein: '#065f46' },
      { front: '#f59e0b', back: '#b45309', vein: '#78350f' },
      { front: '#fbbf24', back: '#d97706', vein: '#92400e' },
    ];

    for (let i = 0; i < NUM_LEAVES; i++) {
      const pal = leafPalettes[i % leafPalettes.length];
      leaves.push({
        x: (Math.random() - 0.5) * 800,
        y: (Math.random() - 0.5) * 900,
        z: Math.random() * 500 - 150,
        vx: (Math.random() - 0.5) * 0.4,
        vy: Math.random() * 0.9 + 0.45,
        vz: (Math.random() - 0.5) * 0.25,
        rotX: Math.random() * Math.PI * 2,
        rotY: Math.random() * Math.PI * 2,
        rotZ: Math.random() * Math.PI * 2,
        vRotX: (Math.random() - 0.5) * 0.025,
        vRotY: (Math.random() - 0.5) * 0.03,
        vRotZ: (Math.random() - 0.5) * 0.015,
        size: Math.random() * 11 + 8,
        colorFront: pal.front,
        colorBack: pal.back,
        veinColor: pal.vein,
      });
    }

    // ==========================================
    // SCENE 3: ROTATING SQUARE CYBER GRID
    // ==========================================
    let gridAngleZ = 0;
    let gridPulse = 0;

    let lastTime = performance.now();

    const render = (currentTime: number) => {
      if (isDisposed) return;
      if (isPaused) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }
      const frameStart = performance.now();

      const dt = Math.min((currentTime - lastTime) / 1000, 0.1);
      lastTime = currentTime;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const fov = 450;

      // ----------------------------------------
      // SCENE 1: COSMIC GALAXY (SOFT LOW GLARE)
      // ----------------------------------------
      if (sceneMode === 1) {
        const coreGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 130);
        coreGrad.addColorStop(0, 'rgba(250, 204, 21, 0.22)');
        coreGrad.addColorStop(0.35, 'rgba(168, 85, 247, 0.18)');
        coreGrad.addColorStop(0.7, 'rgba(6, 182, 212, 0.06)');
        coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 130, 0, Math.PI * 2);
        ctx.fill();

        const tiltX = 0.55;
        const tiltZ = 0.22;

        const projected: Array<{
          px: number;
          py: number;
          pz: number;
          size: number;
          color: string;
          alpha: number;
        }> = [];

        for (const star of galaxyStars) {
          star.angle += star.speed * dt * 60;
          star.twinklePhase += star.twinkleSpeed * dt;

          const gx = Math.cos(star.angle) * star.dist;
          const gz = Math.sin(star.angle) * star.dist;
          const gy = star.yOffset;

          const y1 = gy * Math.cos(tiltX) - gz * Math.sin(tiltX);
          const z1 = gy * Math.sin(tiltX) + gz * Math.cos(tiltX);
          const x2 = gx * Math.cos(tiltZ) - y1 * Math.sin(tiltZ);
          const y2 = gx * Math.sin(tiltZ) + y1 * Math.cos(tiltZ);

          const scale = fov / (fov + z1);
          const px = cx + x2 * scale;
          const py = cy + y2 * scale;

          const twinkle = 0.55 + 0.35 * Math.sin(star.twinklePhase);
          const depthAlpha = Math.max(0.12, Math.min(0.85, (z1 + 350) / 700));

          projected.push({
            px,
            py,
            pz: z1,
            size: star.size * scale,
            color: star.color,
            alpha: twinkle * depthAlpha,
          });
        }

        projected.sort((a, b) => b.pz - a.pz);

        for (const p of projected) {
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.px, p.py, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        for (const pl of planets) {
          pl.angle += pl.speed * dt * 60;
          const gx = Math.cos(pl.angle) * pl.r;
          const gz = Math.sin(pl.angle) * pl.r;
          const y1 = -gz * Math.sin(tiltX);
          const z1 = gz * Math.cos(tiltX);
          const x2 = gx * Math.cos(tiltZ) - y1 * Math.sin(tiltZ);
          const y2 = gx * Math.sin(tiltZ) + y1 * Math.cos(tiltZ);

          const scale = fov / (fov + z1);
          const px = cx + x2 * scale;
          const py = cy + y2 * scale;

          ctx.save();
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = pl.color;
          ctx.beginPath();
          ctx.arc(px, py, pl.size * scale, 0, Math.PI * 2);
          ctx.fill();

          if (pl.ring) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
            ctx.lineWidth = 1.6 * scale;
            ctx.beginPath();
            ctx.ellipse(px, py, pl.size * 2.1 * scale, pl.size * 0.65 * scale, 0.4, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // ----------------------------------------
      // SCENE 2: FALLING EMERALD & GOLD LEAVES
      // ----------------------------------------
      else if (sceneMode === 2) {
        interface ProjectedLeaf {
          x: number;
          y: number;
          z: number;
          scale: number;
          rotX: number;
          rotY: number;
          rotZ: number;
          size: number;
          colorFront: string;
          colorBack: string;
          veinColor: string;
        }

        const projectedLeaves: ProjectedLeaf[] = [];

        for (const lf of leaves) {
          lf.x += lf.vx * dt * 50 + Math.sin(currentTime * 0.0018 + lf.z) * 0.5;
          lf.y += lf.vy * dt * 50;
          lf.z += lf.vz * dt * 25;

          if (lf.y > cy + 450) {
            lf.y = -cy - 100;
            lf.x = (Math.random() - 0.5) * (width + 300);
          }
          if (lf.x > cx + 450) lf.x = -cx - 100;
          if (lf.x < -cx - 450) lf.x = cx + 100;

          lf.rotX += lf.vRotX * dt * 55;
          lf.rotY += lf.vRotY * dt * 55;
          lf.rotZ += lf.vRotZ * dt * 55;

          const scale = fov / (fov + lf.z);
          projectedLeaves.push({
            x: cx + lf.x * scale,
            y: cy + lf.y * scale,
            z: lf.z,
            scale,
            rotX: lf.rotX,
            rotY: lf.rotY,
            rotZ: lf.rotZ,
            size: lf.size * scale,
            colorFront: lf.colorFront,
            colorBack: lf.colorBack,
            veinColor: lf.veinColor,
          });
        }

        projectedLeaves.sort((a, b) => b.z - a.z);

        for (const pl of projectedLeaves) {
          ctx.save();
          ctx.translate(pl.x, pl.y);

          const cosY = Math.cos(pl.rotY);
          const isFront = cosY >= 0;

          ctx.rotate(pl.rotZ);
          ctx.scale(Math.abs(cosY), Math.cos(pl.rotX));

          ctx.beginPath();
          ctx.moveTo(0, -pl.size);
          ctx.quadraticCurveTo(pl.size * 0.8, -pl.size * 0.3, 0, pl.size);
          ctx.quadraticCurveTo(-pl.size * 0.8, -pl.size * 0.3, 0, -pl.size);
          ctx.closePath();

          ctx.fillStyle = isFront ? pl.colorFront : pl.colorBack;
          ctx.globalAlpha = Math.min(0.75, Math.max(0.18, (pl.z + 250) / 500));
          ctx.fill();

          ctx.strokeStyle = pl.veinColor;
          ctx.lineWidth = Math.max(1, 1.3 * pl.scale);
          ctx.beginPath();
          ctx.moveTo(0, -pl.size * 0.9);
          ctx.lineTo(0, pl.size * 1.1);
          ctx.stroke();

          ctx.restore();
        }
      }

      // -------------------------------------------------------------
      // SCENE 3: ROTATING SQUARE CYBER GRID (SOFT LOW GLARE)
      // -------------------------------------------------------------
      else if (sceneMode === 3) {
        gridAngleZ += 0.22 * dt;
        gridPulse += 1.4 * dt;

        // Subtle horizon ambient halo (no blinding bloom)
        const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(width, height) * 0.45);
        halo.addColorStop(0, 'rgba(139, 92, 246, 0.12)');
        halo.addColorStop(0.5, 'rgba(6, 182, 212, 0.06)');
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, width, height);

        const tiltX = 1.02; // Perspective pitch
        const halfLines = 8;
        const step = Math.max(46, Math.min(width, height) * 0.07);
        const extent = halfLines * step;

        const projectGridPoint = (gx: number, gy: number) => {
          // Rotate square plane in Z
          const rx = gx * Math.cos(gridAngleZ) - gy * Math.sin(gridAngleZ);
          const ry = gx * Math.sin(gridAngleZ) + gy * Math.cos(gridAngleZ);

          // Tilt in X for 3D depth plane
          const yTilted = ry * Math.cos(tiltX);
          const zTilted = ry * Math.sin(tiltX) + 120;

          const safeZ = Math.max(-fov + 60, zTilted);
          const scale = fov / (fov + safeZ);

          return {
            px: cx + rx * scale,
            py: cy + yTilted * scale,
            depthAlpha: Math.max(0.08, Math.min(0.45, 0.42 - safeZ / 1600)),
          };
        };

        ctx.save();
        ctx.lineWidth = 1;

        for (let i = -halfLines; i <= halfLines; i++) {
          const offset = i * step;
          const isAccent = i === 0 || Math.abs(i) === 4;

          // Horizontal-axis grid lines
          const pA = projectGridPoint(-extent, offset);
          const pB = projectGridPoint(extent, offset);
          ctx.beginPath();
          ctx.moveTo(pA.px, pA.py);
          ctx.lineTo(pB.px, pB.py);
          ctx.strokeStyle = isAccent
            ? `rgba(168, 85, 247, ${0.32 + 0.08 * Math.sin(gridPulse)})`
            : `rgba(34, 211, 238, ${Math.min(pA.depthAlpha, 0.24)})`;
          ctx.stroke();

          // Perpendicular square grid lines
          const pC = projectGridPoint(offset, -extent);
          const pD = projectGridPoint(offset, extent);
          ctx.beginPath();
          ctx.moveTo(pC.px, pC.py);
          ctx.lineTo(pD.px, pD.py);
          ctx.strokeStyle = isAccent
            ? `rgba(16, 185, 129, ${0.28 + 0.06 * Math.cos(gridPulse)})`
            : `rgba(56, 189, 248, ${Math.min(pC.depthAlpha, 0.22)})`;
          ctx.stroke();
        }

        // Floating subtle 3D rotating center square wireframe
        const boxHalf = step * 2.2;
        const corners = [
          projectGridPoint(-boxHalf, -boxHalf),
          projectGridPoint(boxHalf, -boxHalf),
          projectGridPoint(boxHalf, boxHalf),
          projectGridPoint(-boxHalf, boxHalf),
        ];
        ctx.beginPath();
        ctx.moveTo(corners[0].px, corners[0].py);
        corners.slice(1).forEach((c) => ctx.lineTo(c.px, c.py));
        ctx.closePath();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.restore();
      }

      const drawMs = performance.now() - frameStart;
      if (isSoftwareRenderer || drawMs > 6) {
        timerId = window.setTimeout(() => {
          if (!isDisposed) {
            animationFrameId = requestAnimationFrame(render);
          }
        }, isSoftwareRenderer ? 140 : Math.min(48, Math.round(drawMs * 2)));
      } else {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(animationFrameId);
      if (timerId !== null) clearTimeout(timerId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', updatePauseState);
      if (motionQuery?.removeEventListener) {
        motionQuery.removeEventListener('change', updatePauseState);
      }
    };
  }, [sceneMode]);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}
      aria-hidden="true"
      data-testid="real-depth-3d-canvas"
      data-scene-mode={sceneMode}
    />
  );
};
