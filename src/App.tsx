import { useEffect, useRef, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import { getDesktopApi, type OllieDesktopApi } from './desktop';
import { PetSurface } from './PetSurface';
import { TestMessagePanel } from './TestMessagePanel';
import { defaultPetPosition, type PetPosition, type PetState } from './pet';

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

interface AppProps {
  desktop?: OllieDesktopApi;
}

function getSurface() {
  const requestedSurface = new URLSearchParams(window.location.search).get('surface');
  return requestedSurface === 'pet' || requestedSurface === 'settings' ? requestedSurface : 'preview';
}

export default function App({ desktop = getDesktopApi() }: AppProps) {
  const surface = getSurface();
  const stageRef = useRef<HTMLElement>(null);
  const timersRef = useRef<number[]>([]);
  const [petState, setPetState] = useState<PetState>('idle');
  const [position, setPosition] = useState<PetPosition>(defaultPetPosition);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (surface !== 'preview') {
      return;
    }

    let current = true;

    void desktop.getPetPlacement().then(
      (savedPosition) => {
        if (current && savedPosition) {
          setPosition(savedPosition);
        }
      },
      () => undefined,
    );

    return () => {
      current = false;
    };
  }, [desktop, surface]);

  function clearSequence() {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
  }

  function schedule(callback: () => void, delay: number) {
    timersRef.current.push(window.setTimeout(callback, delay));
  }

  function runExitSequence() {
    clearSequence();
    setPetState('gentle-drop');
    schedule(() => setPetState('land'), 160);
    schedule(() => setPetState('shake'), 360);
    schedule(() => setPetState('groom'), 720);
    schedule(() => setPetState('look'), 1320);
    schedule(() => setPetState('jump-away'), 1640);
    schedule(() => {
      setPetState('hidden');
      void desktop.hidePet();
    }, 2020);
  }

  function runMessageSequence(nextMessage: string) {
    clearSequence();
    setMessage(nextMessage);
    setPetState('arriving');
    schedule(() => setPetState('speaking'), 360);
    schedule(() => setPetState('jump-away'), 5360);
    schedule(() => setPetState('hidden'), 5740);
  }

  async function sendMessage(nextMessage: string) {
    await desktop.presentPetMessage(nextMessage);
    runMessageSequence(nextMessage);
  }

  useEffect(() => {
    if (surface !== 'pet' || !('__TAURI_INTERNALS__' in window)) {
      return;
    }

    let unlisten: (() => void) | undefined;
    void listen<string>('ollie://pet-message', (event) => runMessageSequence(event.payload)).then(
      (removeListener) => {
        unlisten = removeListener;
      },
    );

    return () => unlisten?.();
  }, [surface]);

  function updateDragPosition(clientX: number, clientY: number) {
    const stage = stageRef.current;
    if (!stage) {
      return;
    }

    const bounds = stage.getBoundingClientRect();
    const compactPet = window.matchMedia('(max-width: 760px)').matches;
    const petWidth = compactPet ? 192 : 236;
    const petHeight = compactPet ? 216 : 264;
    const edgeInset = 16;
    const minX = ((petWidth / 2 + edgeInset) / bounds.width) * 100;
    const maxX = ((bounds.width - petWidth / 2 - edgeInset) / bounds.width) * 100;
    const minY = ((petHeight + edgeInset) / bounds.height) * 100;
    const maxY = ((bounds.height - edgeInset) / bounds.height) * 100;

    const nextPosition = {
      x: clamp(((clientX - bounds.left) / bounds.width) * 100, minX, maxX),
      y: clamp(((clientY - bounds.top) / bounds.height) * 100, minY, maxY),
    };
    setPosition(nextPosition);
    return nextPosition;
  }

  function persistPlacement(nextPosition: PetPosition | undefined) {
    if (!nextPosition) {
      return;
    }

    void desktop.savePetPlacement(nextPosition).catch(() => undefined);
  }

  if (surface === 'pet') {
    return (
      <main className="native-pet-shell">
        <section aria-label="Ollie pet" className="native-pet-stage" ref={stageRef}>
          <PetSurface
            message={message}
            onPointerDown={(event) => {
              clearSequence();
              event.currentTarget.setPointerCapture(event.pointerId);
              void desktop.startPetDrag();
              setPetState('held');
            }}
            onPointerUp={(event) => {
              if (petState === 'held') {
                event.currentTarget.releasePointerCapture(event.pointerId);
                persistPlacement(position);
                runExitSequence();
              }
            }}
            position={position}
            state={petState}
          />
        </section>
      </main>
    );
  }

  return (
    <main className={surface === 'settings' ? 'native-settings-shell' : 'ollie-shell'}>
      <aside className="settings-panel">
        <div className="brand-lockup">
          <span className="brand-mark" />
          <span>Ollie</span>
        </div>
        <div className="settings-intro">
          <p className="eyebrow">Pet settings</p>
          <h1>A small moment, right on time.</h1>
          <p>Ollie stays out of the way until there is something worth saying.</p>
        </div>
        <TestMessagePanel onSend={sendMessage} />
      </aside>

      {surface === 'preview' ? (
        <section aria-label="Ollie pet preview" className="pet-stage" ref={stageRef}>
          <div className="stage-label">Desktop preview</div>
          <PetSurface
            message={message}
            onPointerDown={(event) => {
              clearSequence();
              event.currentTarget.setPointerCapture(event.pointerId);
              void desktop.startPetDrag();
              updateDragPosition(event.clientX, event.clientY);
              setPetState('held');
            }}
            onPointerMove={(event) => {
              if (petState === 'held') {
                updateDragPosition(event.clientX, event.clientY);
              }
            }}
            onPointerUp={(event) => {
              if (petState === 'held') {
                event.currentTarget.releasePointerCapture(event.pointerId);
                persistPlacement(updateDragPosition(event.clientX, event.clientY));
                runExitSequence();
              }
            }}
            position={position}
            state={petState}
          />
        </section>
      ) : null}
    </main>
  );
}
