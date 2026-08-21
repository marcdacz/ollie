import { useEffect, useState } from 'react';
import { getCatTheme, type CatThemeId } from './cat';

interface PeekingCatProps {
  motion?: CatMotionState;
  theme: CatThemeId;
}

export type CatMotionState = 'routine' | 'hidden' | 'peeking' | 'rolling' | 'looking-straight' | 'blinking' | 'awaiting-ack' | 'leaving';

const ROUTINE_DURATION = 20_000;
const EYE_KEYFRAMES = [
  { progress: 0, x: -9, y: -8 },
  { progress: 0.105, x: -9, y: -8 },
  { progress: 0.145, x: 9, y: -8 },
  { progress: 0.185, x: -9, y: -8 },
  { progress: 0.225, x: 9, y: -8 },
  { progress: 0.28, x: 0, y: 0 },
  { progress: 0.42, x: 0, y: 0 },
  { progress: 0.43, x: -9, y: -8 },
  { progress: 0.47, x: 9, y: -8 },
  { progress: 0.51, x: -9, y: -8 },
  { progress: 0.55, x: 9, y: -8 },
  { progress: 0.61, x: 0, y: 0 },
  { progress: 1, x: 0, y: 0 },
] as const;

const ACKNOWLEDGEMENT_EYE_KEYFRAMES = [
  { progress: 0, x: -9, y: -8 },
  { progress: 0.12, x: -9, y: -8 },
  { progress: 0.25, x: 9, y: -8 },
  { progress: 0.38, x: -9, y: -8 },
  { progress: 0.51, x: 9, y: -8 },
  { progress: 0.64, x: 0, y: 0 },
  { progress: 0.78, x: 0, y: 0 },
  { progress: 0.9, x: -9, y: -8 },
  { progress: 1, x: -9, y: -8 },
] as const;

/** Ollie's approved peeking-cat direction, rebuilt as editable vector artwork. */
export function PeekingCat({ motion = 'routine', theme }: PeekingCatProps) {
  const colors = getCatTheme(theme);
  const eyeOffset = useEyeOffset(motion);

  return (
    <svg aria-label="Ollie the cat" className={`peeking-cat peeking-cat--${motion}`} role="img" viewBox="0 0 320 264">
      <path
        d="M14 264V66c0-23 20-44 40-24l61 46h90l61-46c20-20 40 1 40 24v198Z"
        fill={colors.coat}
      />

      <g className="peeking-cat__eye peeking-cat__eye--left">
        <circle cx="95" cy="204" fill="#fff" r="38" />
        <g className="peeking-cat__pupil peeking-cat__pupil--left">
          <circle className="peeking-cat__pupil-piece" cx={95 + eyeOffset.x} cy={204 + eyeOffset.y} fill={colors.eyes} r="28" />
          <circle className="peeking-cat__catchlight" cx={109 + eyeOffset.x} cy={190 + eyeOffset.y} fill="#fff" r="8" />
        </g>
      </g>
      <g className="peeking-cat__eye peeking-cat__eye--right">
        <circle cx="218" cy="204" fill="#fff" r="38" />
        <g className="peeking-cat__pupil peeking-cat__pupil--right">
          <circle className="peeking-cat__pupil-piece" cx={218 + eyeOffset.x} cy={204 + eyeOffset.y} fill={colors.eyes} r="28" />
          <circle className="peeking-cat__catchlight" cx={232 + eyeOffset.x} cy={190 + eyeOffset.y} fill="#fff" r="8" />
        </g>
      </g>

      <path d="M160 220c-9 0-16 6-16 12 0 6 6 10 12 11-1 7-5 13-11 19h30c-6-6-10-12-11-19 6-1 12-5 12-11 0-6-7-12-16-12Z" fill={colors.pad} />
      <path d="M160 243v19" fill="none" stroke={colors.pad} strokeLinecap="round" strokeWidth="4" />

      <Paw color={colors.paw} pad={colors.pad} side="left" />
      <Paw color={colors.paw} pad={colors.pad} side="right" />
    </svg>
  );
}

function useEyeOffset(motion: CatMotionState) {
  const [elapsed, setElapsed] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateReducedMotion = () => setReducedMotion(media.matches);
    updateReducedMotion();
    media.addEventListener('change', updateReducedMotion);
    return () => media.removeEventListener('change', updateReducedMotion);
  }, []);

  useEffect(() => {
    if ((motion !== 'routine' && motion !== 'awaiting-ack') || reducedMotion) {
      return;
    }

    const duration = motion === 'awaiting-ack' ? 5_000 : ROUTINE_DURATION;
    const start = performance.now();
    let frame = 0;
    const update = (time: number) => {
      setElapsed((time - start) % duration);
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [motion, reducedMotion]);

  if (reducedMotion || motion === 'looking-straight' || motion === 'blinking') {
    return { x: 0, y: 0 };
  }
  if (motion === 'peeking' || motion === 'rolling' || motion === 'hidden') {
    return motion === 'rolling' ? { x: 9, y: -8 } : { x: -9, y: -8 };
  }

  return interpolateEyeOffset(elapsed / (motion === 'awaiting-ack' ? 5_000 : ROUTINE_DURATION), motion === 'awaiting-ack' ? ACKNOWLEDGEMENT_EYE_KEYFRAMES : EYE_KEYFRAMES);
}

function interpolateEyeOffset(progress: number, keyframes: readonly { progress: number; x: number; y: number }[]) {
  const nextIndex = keyframes.findIndex((keyframe) => keyframe.progress >= progress);
  if (nextIndex <= 0) {
    return keyframes[0];
  }

  const previous = keyframes[nextIndex - 1];
  const next = keyframes[nextIndex];
  const segmentProgress = (progress - previous.progress) / (next.progress - previous.progress);
  const easedProgress = 0.5 - Math.cos(Math.PI * segmentProgress) / 2;
  return {
    x: previous.x + (next.x - previous.x) * easedProgress,
    y: previous.y + (next.y - previous.y) * easedProgress,
  };
}

function Paw({ color, pad, side }: { color: string; pad: string; side: 'left' | 'right' }) {
  const isLeft = side === 'left';
  const center = isLeft ? 44 : 276;
  const toes = isLeft
    ? [{ x: 20, y: 253 }, { x: 35, y: 242 }, { x: 51, y: 248 }, { x: 66, y: 242 }]
    : [{ x: 254, y: 253 }, { x: 269, y: 242 }, { x: 285, y: 248 }, { x: 300, y: 242 }];

  return (
    <g className={`peeking-cat__paw peeking-cat__paw--${side}`}>
      <ellipse cx={center} cy="263" fill={color} rx="40" ry="34" />
      {toes.map(({ x, y }) => {
        return <ellipse cx={x} cy={y} fill={pad} key={x} rx="7" ry="11" transform={`rotate(${isLeft ? -18 : 18} ${x} ${y})`} />;
      })}
      <path
        d={`M${center} 261c-12 0-20 11-20 23 0 7 5 11 11 8l9-4 9 4c6 3 11-1 11-8 0-12-8-23-20-23Z`}
        fill={pad}
      />
    </g>
  );
}
