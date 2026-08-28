import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import type { CatCorner } from './cat';
import { PeekingCat } from './PeekingCat';
import { Button } from './design-system/components';

export function PetMessagePlayground() {
  const [corner, setCorner] = useState<CatCorner>('bottom-right');
  const [draft, setDraft] = useState('Time for a small stretch?');
  const [message, setMessage] = useState('');
  const stageRef = useRef<HTMLDivElement>(null);
  const trimmedDraft = draft.trim();

  function showMessage() {
    if (trimmedDraft) {
      setMessage(trimmedDraft);
    }
  }

  return (
    <section className="pet-message-playground" aria-label="Pet message playground">
      <div className={`cat-message-stage cat-message-stage--${corner}`} ref={stageRef}>
        <PeekingCat motion="looking-straight" theme="apricot" />
        {message ? <PetSpeechBubble corner={corner} stageRef={stageRef} text={message} /> : null}
      </div>

      <form className="message-playground-controls" onSubmit={(event) => { event.preventDefault(); showMessage(); }}>
        <fieldset className="message-position-options">
          <legend>Cat position</legend>
          {(['bottom-left', 'bottom-right'] as const).map((option) => (
            <label className="corner-option" key={option}>
              <input checked={corner === option} name="message-corner" onChange={() => setCorner(option)} type="radio" value={option} />
              <span>{option === 'bottom-left' ? 'Bottom left' : 'Bottom right'}</span>
            </label>
          ))}
        </fieldset>

        <div className="message-input-group">
          <label htmlFor="storybook-pet-message">Test message</label>
          <textarea
            id="storybook-pet-message"
            maxLength={140}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Write what Ollie should say"
            value={draft}
          />
          <p className="message-character-count">{draft.length}/140</p>
        </div>

        <div className="message-actions">
          <Button disabled={!trimmedDraft} type="submit">Show message</Button>
          <Button disabled={!message} onClick={() => setMessage('')} variant="secondary">Hide message</Button>
        </div>
      </form>
    </section>
  );
}

interface PetSpeechBubbleProps {
  acknowledgementLabel?: string;
  acknowledgementRequired?: boolean;
  animated?: boolean;
  corner: CatCorner;
  onAcknowledge?: () => void;
  stageRef: RefObject<HTMLElement | null>;
  text: string;
}

interface BubblePosition {
  left: number;
  tailOffset: number;
  tailSide: 'bottom';
  top: number;
}

export function PetSpeechBubble({ acknowledgementLabel = 'OK', acknowledgementRequired = false, animated = false, corner, onAcknowledge, stageRef, text }: PetSpeechBubbleProps) {
  const bubbleRef = useRef<HTMLElement>(null);
  const [position, setPosition] = useState<BubblePosition | null>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const bubble = bubbleRef.current;
    const cat = stage?.querySelector<SVGSVGElement>('.peeking-cat');
    if (!stage || !bubble || !cat) {
      return;
    }

    const positionBubble = () => {
      const stageBounds = stage.getBoundingClientRect();
      const catBounds = cat.getBoundingClientRect();
      const bubbleBounds = bubble.getBoundingClientRect();
      if (!stageBounds.width || !stageBounds.height || !catBounds.width || !bubbleBounds.width) {
        return;
      }

      const catLeft = catBounds.left - stageBounds.left;
      const catRight = catBounds.right - stageBounds.left;
      const catCenter = (catLeft + catRight) / 2;
      const idealLeft = catCenter - bubbleBounds.width / 2;
      const inset = designPixel(stage, '--pet-usable-inset');
      const compactSpace = designPixel(stage, '--space-4');
      const left = clamp(idealLeft, inset, stageBounds.width - inset - bubbleBounds.width);
      const restingCatHeight = catBounds.width * 264 / 320;
      const top = clamp(stageBounds.height - restingCatHeight - bubbleBounds.height - compactSpace, inset, stageBounds.height - inset - bubbleBounds.height);
      const tailOffset = clamp(catCenter - left, compactSpace, bubbleBounds.width - compactSpace);
      const nextPosition = { left, tailOffset, tailSide: 'bottom' as const, top };

      setPosition((previous) => previous && JSON.stringify(previous) === JSON.stringify(nextPosition) ? previous : nextPosition);
    };

    positionBubble();
    const observer = new ResizeObserver(positionBubble);
    observer.observe(stage);
    observer.observe(bubble);
    return () => observer.disconnect();
  }, [corner, stageRef, text]);

  const style = position
    ? { '--tail-offset': `${position.tailOffset}px`, left: `${position.left}px`, top: `${position.top}px` } as CSSProperties
    : { visibility: 'hidden' } as CSSProperties;

  return (
    <aside
      aria-live="polite"
      className={`pet-speech-bubble ${animated ? acknowledgementRequired ? 'pet-speech-bubble--awaiting-ack' : 'pet-speech-bubble--routine' : ''} ${position ? `pet-speech-bubble--tail-${position.tailSide}` : ''}`}
      data-testid="pet-speech-bubble"
      ref={bubbleRef}
      style={style}
    >
      <RichMessage text={text} />
      {acknowledgementRequired ? <Button className="pet-speech-bubble__acknowledge" onClick={onAcknowledge} size="compact">{acknowledgementLabel}</Button> : null}
    </aside>
  );
}

function RichMessage({ text }: { text: string }) {
  return <>{text.split('\n').map((line, index) => (
    <span key={`${line}-${index}`}>
      {index ? <br /> : null}
      {line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, partIndex) => {
        if (part.startsWith('**') && part.endsWith('**')) return <strong key={partIndex}>{part.slice(2, -2)}</strong>;
        if (part.startsWith('*') && part.endsWith('*')) return <em key={partIndex}>{part.slice(1, -1)}</em>;
        if (part.startsWith('`') && part.endsWith('`')) return <code key={partIndex}>{part.slice(1, -1)}</code>;
        return part;
      })}
    </span>
  ))}</>;
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), Math.max(minimum, maximum));
}

function designPixel(element: Element, token: string) {
  return Number.parseFloat(getComputedStyle(element).getPropertyValue(token)) || 16;
}
