import { useLayoutEffect, useRef, useState, type PointerEventHandler } from 'react';
import {
  SpeechBubble,
  type BubblePlacement,
  type BubbleSide,
} from './SpeechBubble';
import { OlliePet } from './OlliePet';
import type { PetPosition, PetState } from './pet';

interface PetSurfaceProps {
  state: PetState;
  position: PetPosition;
  message?: string;
  onPointerDown?: PointerEventHandler<HTMLButtonElement>;
  onPointerMove?: PointerEventHandler<HTMLButtonElement>;
  onPointerUp?: PointerEventHandler<HTMLButtonElement>;
}

const BUBBLE_EDGE_INSET = 16;
// Includes the 9px tail that extends outside the bubble's main bounds.
const BUBBLE_GAP = 16;
// The code-native display spans 26–75% of Ollie's intrinsic 256px width.
const DISPLAY_LEFT_RATIO = 0.26;
const DISPLAY_RIGHT_RATIO = 0.75;
const DISPLAY_CENTER_Y_RATIO = 0.54;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function PetSurface({
  state,
  position,
  message,
  onPointerDown,
  onPointerMove,
  onPointerUp,
}: PetSurfaceProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [bubblePlacement, setBubblePlacement] = useState<BubblePlacement | null>(null);

  useLayoutEffect(() => {
    if (!message || state !== 'speaking') {
      setBubblePlacement(null);
      return;
    }

    function placeBubble() {
      const surface = surfaceRef.current;
      const anchor = anchorRef.current;
      const bubble = bubbleRef.current;

      if (!surface || !anchor || !bubble) {
        return;
      }

      const surfaceBounds = surface.getBoundingClientRect();
      const anchorBounds = anchor.getBoundingClientRect();
      const bubbleBounds = bubble.getBoundingClientRect();
      const availableWidth = surfaceBounds.width - BUBBLE_EDGE_INSET * 2;
      const availableHeight = surfaceBounds.height - BUBBLE_EDGE_INSET * 2;
      const bubbleWidth = Math.min(bubbleBounds.width, availableWidth);
      const bubbleHeight = Math.min(bubbleBounds.height, availableHeight);
      // These ratios track the Tide pet's display, keeping the bubble clear of its eyes.
      const faceLeft = anchorBounds.left - surfaceBounds.left + anchorBounds.width * DISPLAY_LEFT_RATIO;
      const faceRight = anchorBounds.left - surfaceBounds.left + anchorBounds.width * DISPLAY_RIGHT_RATIO;
      const mouthY = anchorBounds.top - surfaceBounds.top + anchorBounds.height * DISPLAY_CENTER_Y_RATIO;
      const availableBySide: Record<BubbleSide, number> = {
        left: faceLeft - BUBBLE_GAP - BUBBLE_EDGE_INSET,
        right: surfaceBounds.width - BUBBLE_EDGE_INSET - faceRight - BUBBLE_GAP,
      };
      const side: BubbleSide = availableBySide.right >= availableBySide.left ? 'right' : 'left';
      const maxWidth = Math.min(280, Math.max(0, availableBySide[side]));
      const positionedWidth = Math.min(bubbleWidth, maxWidth);
      const left = clamp(
        side === 'right' ? faceRight + BUBBLE_GAP : faceLeft - BUBBLE_GAP - positionedWidth,
        BUBBLE_EDGE_INSET,
        Math.max(BUBBLE_EDGE_INSET, surfaceBounds.width - BUBBLE_EDGE_INSET - positionedWidth),
      );
      const top = clamp(
        mouthY - bubbleHeight / 2,
        BUBBLE_EDGE_INSET,
        Math.max(BUBBLE_EDGE_INSET, surfaceBounds.height - BUBBLE_EDGE_INSET - bubbleHeight),
      );

      setBubblePlacement({
        left,
        maxWidth,
        side,
        tailOffset: clamp(mouthY - top, 20, Math.max(20, bubbleHeight - 20)),
        top,
      });
    }

    placeBubble();
    const resizeObserver = new ResizeObserver(placeBubble);
    resizeObserver.observe(surfaceRef.current!);
    resizeObserver.observe(bubbleRef.current!);
    window.addEventListener('resize', placeBubble);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', placeBubble);
    };
  }, [message, position.x, position.y, state]);

  if (state === 'hidden') {
    return null;
  }

  const bubbleSide = position.x > 56 ? 'left' : 'right';

  return (
    <div className="pet-surface" ref={surfaceRef}>
      <div
        className={`pet-anchor pet-anchor--${state}`}
        data-testid="pet-anchor"
        ref={anchorRef}
        style={{ left: `${position.x}%`, top: `${position.y}%` }}
      >
        <button
          aria-label="Move Ollie"
          className={`pet-avatar pet-avatar--${state}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          tabIndex={-1}
          type="button"
        >
          <OlliePet state={state} />
        </button>
      </div>
      {message && state === 'speaking' ? (
        <SpeechBubble
          message={message}
          placement={bubblePlacement ?? undefined}
          ref={bubbleRef}
          side={bubblePlacement?.side ?? bubbleSide}
        />
      ) : null}
    </div>
  );
}
