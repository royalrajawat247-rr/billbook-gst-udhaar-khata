export interface TiltRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TiltResult {
  rotateX: number;
  rotateY: number;
  glareX: number;
  glareY: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(value * factor) / factor;
  // Normalize -0 to +0 for clean CSS output and strict equality
  return rounded === 0 ? 0 : rounded;
}

/**
 * Computes soft, low-glare 3D perspective tilt angles (clamped within -6deg to 6deg)
 * and specular highlight coordinates for 60fps CSS custom-property transforms.
 */
export function computeTiltAngles(
  clientX: number,
  clientY: number,
  rect: TiltRect,
  maxTiltDeg = 6
): TiltResult {
  if (
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    return { rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 };
  }

  const boundedMax = clamp(maxTiltDeg, 0, 6);
  const nx = clamp((clientX - rect.left) / rect.width, 0, 1) - 0.5;
  const ny = clamp((clientY - rect.top) / rect.height, 0, 1) - 0.5;

  const rotateY = clamp(roundTo(nx * 2 * boundedMax), -6, 6);
  const rotateX = clamp(roundTo(-ny * 2 * boundedMax), -6, 6);
  const glareX = roundTo((nx + 0.5) * 100, 1);
  const glareY = roundTo((ny + 0.5) * 100, 1);

  return { rotateX, rotateY, glareX, glareY };
}
