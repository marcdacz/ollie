import { useEffect, useRef, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import { defaultCatPreferences, type CatPreferences } from './cat';
import { getDesktopApi, type OllieDesktopApi } from './desktop';
import { PeekingCat } from './PeekingCat';
import { PetPreferencesPanel } from './PetPreferencesPanel';
import { PetSpeechBubble } from './PetMessagePlayground';
import { TestMessagePanel } from './TestMessagePanel';

interface AppProps {
  desktop?: OllieDesktopApi;
}

interface PetMessagePayload {
  acknowledgementRequired: boolean;
  message: string;
}

function getSurface() {
  const requestedSurface = new URLSearchParams(window.location.search).get('surface');
  return requestedSurface === 'pet' || requestedSurface === 'settings' ? requestedSurface : 'preview';
}

export default function App({ desktop = getDesktopApi() }: AppProps) {
  const surface = getSurface();
  const [preferences, setPreferences] = useState<CatPreferences>(defaultCatPreferences);
  const [error, setError] = useState('');
  const [testMessage, setTestMessage] = useState('');
  const [testRun, setTestRun] = useState(0);
  const [testComplete, setTestComplete] = useState(false);
  const [requiresAcknowledgement, setRequiresAcknowledgement] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const previewRef = useRef<HTMLElement>(null);
  const petStageRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.documentElement.dataset.ollieSurface = surface;
    return () => {
      delete document.documentElement.dataset.ollieSurface;
    };
  }, [surface]);

  useEffect(() => {
    let current = true;
    void desktop.getCatPreferences().then(
      (saved) => {
        if (current) {
          setPreferences(saved);
        }
      },
      () => current && setError('Ollie could not load saved preferences.'),
    );
    return () => {
      current = false;
    };
  }, [desktop]);

  useEffect(() => {
    if (surface !== 'pet' || !('__TAURI_INTERNALS__' in window)) {
      return;
    }

    let unlistenPreferences: (() => void) | undefined;
    let unlistenMessage: (() => void) | undefined;
    void listen<CatPreferences>('ollie://cat-preferences', (event) => setPreferences(event.payload)).then((removeListener) => {
      unlistenPreferences = removeListener;
    });
    void listen<PetMessagePayload>('ollie://pet-message', (event) => {
      setTestMessage(event.payload.message);
      setRequiresAcknowledgement(event.payload.acknowledgementRequired);
      setTestComplete(false);
      setIsLeaving(false);
      setTestRun((run) => run + 1);
    }).then((removeListener) => {
      unlistenMessage = removeListener;
    });
    return () => {
      unlistenPreferences?.();
      unlistenMessage?.();
    };
  }, [surface]);

  async function updatePreferences(nextPreferences: CatPreferences) {
    const previousPreferences = preferences;
    setPreferences(nextPreferences);
    setError('');
    try {
      await desktop.saveCatPreferences(nextPreferences);
    } catch {
      setPreferences(previousPreferences);
      setError('Ollie could not save that preference. Please try again.');
    }
  }

  async function runTestMessage(message: string, acknowledgementRequired: boolean) {
    setTestMessage(message);
    setTestComplete(false);
    setRequiresAcknowledgement(acknowledgementRequired);
    setIsLeaving(false);
    setTestRun((run) => run + 1);

    if (surface !== 'settings') {
      return;
    }

    setError('');
    try {
      await desktop.presentPetMessage(message, acknowledgementRequired);
    } catch {
      setError('Ollie could not appear. Please try again.');
    }
  }

  function acknowledgeTestMessage() {
    setTestMessage('');
    setRequiresAcknowledgement(false);
    setIsLeaving(true);
  }

  useEffect(() => {
    if (!testRun || requiresAcknowledgement || isLeaving || testComplete) return;
    const timer = window.setTimeout(() => {
      setTestMessage('');
      setTestComplete(true);
    }, 14_400);
    return () => window.clearTimeout(timer);
  }, [isLeaving, requiresAcknowledgement, testComplete, testRun]);

  useEffect(() => {
    if (!isLeaving) return;
    const timer = window.setTimeout(() => {
      setTestComplete(true);
      setIsLeaving(false);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [isLeaving]);

  useEffect(() => {
    if (surface !== 'pet' || !testComplete) return;
    const timer = window.setTimeout(() => {
      void desktop.hidePet();
    }, 600);
    return () => window.clearTimeout(timer);
  }, [desktop, surface, testComplete]);

  if (surface === 'pet') {
    return (
      <main className={`cat-surface cat-surface--${preferences.corner}`} ref={petStageRef}>
        <PeekingCat
          key={`native-cat-${testRun}`}
          motion={isLeaving ? 'leaving' : testComplete ? 'hidden' : testRun && requiresAcknowledgement ? 'awaiting-ack' : 'routine'}
          theme={preferences.theme}
        />
        {testMessage ? (
          <PetSpeechBubble
            acknowledgementRequired={requiresAcknowledgement}
            animated
            corner={preferences.corner}
            key={`native-bubble-${testRun}`}
            onAcknowledge={acknowledgeTestMessage}
            stageRef={petStageRef}
            text={testMessage}
          />
        ) : null}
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
        <PetPreferencesPanel onChange={updatePreferences} preferences={preferences} />
        <TestMessagePanel onSend={runTestMessage} />
        {error ? <p className="field-error" role="alert">{error}</p> : null}
      </aside>
      {surface === 'preview' ? (
        <section aria-label="Ollie cat preview" className={`cat-preview cat-preview--${preferences.corner}`} ref={previewRef}>
          <span className="stage-label">Desktop preview</span>
          <PeekingCat
            key={`cat-${testRun}`}
            motion={isLeaving ? 'leaving' : testRun && requiresAcknowledgement ? 'awaiting-ack' : testComplete ? 'hidden' : 'routine'}
            theme={preferences.theme}
          />
          {testMessage ? (
            <PetSpeechBubble
              acknowledgementRequired={requiresAcknowledgement}
              animated
              corner={preferences.corner}
              key={`bubble-${testRun}`}
              onAcknowledge={acknowledgeTestMessage}
              stageRef={previewRef}
              text={testMessage}
            />
          ) : null}
        </section>
      ) : null}
    </main>
  );
}
