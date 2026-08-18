import { forwardRef, type CSSProperties } from 'react';

export type BubbleSide = 'left' | 'right';

export interface BubblePlacement {
  left: number;
  maxWidth: number;
  side: BubbleSide;
  tailOffset: number;
  top: number;
}

interface SpeechBubbleProps {
  message: string;
  placement?: BubblePlacement;
  side?: BubbleSide;
}

export const SpeechBubble = forwardRef<HTMLDivElement, SpeechBubbleProps>(function SpeechBubble(
  { message, placement, side = 'right' },
  ref,
) {
  const style = placement
    ? ({
        '--bubble-tail-offset': `${placement.tailOffset}px`,
        left: `${placement.left}px`,
        maxWidth: `${placement.maxWidth}px`,
        top: `${placement.top}px`,
      } as CSSProperties)
    : undefined;
  const placementClass = placement
    ? 'speech-bubble--positioned'
    : ref
      ? 'speech-bubble--measuring'
      : '';

  return (
    <div
      aria-live="polite"
      className={`speech-bubble speech-bubble--${side} ${placementClass}`}
      ref={ref}
      role="status"
      style={style}
    >
      <p>{message}</p>
    </div>
  );
});
