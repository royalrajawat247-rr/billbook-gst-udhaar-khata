import React, { useEffect, useRef, useState } from 'react';
import { formatINR } from '../utils/billing';

interface AnimatedCounterProps {
  value: number;
  isCurrency?: boolean;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  isCurrency = true,
  prefix = '',
  suffix = '',
  durationMs = 460,
  className = '',
}) => {
  const safeTarget = Number.isFinite(value) ? value : 0;
  const startFromZero = !prefersReducedMotion() && safeTarget !== 0;

  const [displayValue, setDisplayValue] = useState<number>(startFromZero ? 0 : safeTarget);
  const [isSettled, setIsSettled] = useState<boolean>(!startFromZero);
  const [isTallying, setIsTallying] = useState<boolean>(false);

  const currentValRef = useRef<number>(startFromZero ? 0 : safeTarget);
  const prevTargetRef = useRef<number>(safeTarget);
  const hasMountedRef = useRef<boolean>(false);

  useEffect(() => {
    const endVal = Number.isFinite(value) ? value : 0;
    const reduced = prefersReducedMotion() || (typeof document !== 'undefined' && document.hidden);

    if (reduced) {
      currentValRef.current = endVal;
      prevTargetRef.current = endVal;
      hasMountedRef.current = true;
      setDisplayValue(endVal);
      setIsSettled(true);
      setIsTallying(false);
      return;
    }

    const startVal = currentValRef.current;
    const valueChangedAfterMount = hasMountedRef.current && prevTargetRef.current !== endVal;
    hasMountedRef.current = true;
    prevTargetRef.current = endVal;

    if (startVal === endVal) {
      setDisplayValue(endVal);
      setIsSettled(true);
      return;
    }

    setIsSettled(false);
    if (valueChangedAfterMount) {
      setIsTallying(true);
    }

    let frameId: number;
    const startTime = performance.now();

    const step = (now: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        currentValRef.current = endVal;
        setDisplayValue(endVal);
        setIsSettled(true);
        setIsTallying(false);
        return;
      }

      const elapsed = Math.max(0, now - startTime);
      const progress = durationMs <= 0 ? 1 : Math.max(0, Math.min(1, elapsed / durationMs));
      // Ease out cubic for smooth currency tally settle
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (endVal - startVal) * eased;

      currentValRef.current = current;
      setDisplayValue(current);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        currentValRef.current = endVal;
        setDisplayValue(endVal);
        setIsSettled(true);
        setIsTallying(false);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [value, durationMs]);

  const targetVal = Number.isFinite(value) ? value : 0;
  const activeVal = isSettled ? targetVal : displayValue;
  const formatted = isCurrency
    ? formatINR(
        isSettled || !Number.isInteger(targetVal)
          ? Math.round(activeVal * 100) / 100
          : Math.round(activeVal)
      )
    : `${Number.isInteger(targetVal) ? Math.round(activeVal) : Math.round(activeVal * 100) / 100}`;

  return (
    <span
      className={`tabular-nums inline-block transition-transform duration-200 ${
        isTallying ? 'scale-[1.03] brightness-110' : ''
      } ${className}`}
    >
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};
