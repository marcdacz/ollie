import { useId, type CSSProperties } from 'react';
import { catThemes, type CatPreferences } from './cat';

interface PetPreferencesPanelProps {
  disabled?: boolean;
  onChange: (preferences: CatPreferences) => void;
  preferences: CatPreferences;
}

export function PetPreferencesPanel({ disabled = false, onChange, preferences }: PetPreferencesPanelProps) {
  const cornerLegendId = useId();
  const themeLegendId = useId();

  return (
    <section className="pet-preferences" aria-label="Cat preferences">
      <div className="section-heading">
        <p className="eyebrow">A quiet companion</p>
        <h1>Ollie’s spot</h1>
        <p>Choose where Ollie peeks from and make the colours your own.</p>
      </div>

      <fieldset disabled={disabled}>
        <legend id={cornerLegendId}>Position</legend>
        <div aria-labelledby={cornerLegendId} className="corner-options">
          {(['bottom-left', 'bottom-right'] as const).map((corner) => (
            <label className="corner-option" key={corner}>
              <input
                checked={preferences.corner === corner}
                name="corner"
                onChange={() => onChange({ ...preferences, corner })}
                type="radio"
                value={corner}
              />
              <span>{corner === 'bottom-left' ? 'Bottom left' : 'Bottom right'}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset disabled={disabled}>
        <legend id={themeLegendId}>Colours</legend>
        <div aria-labelledby={themeLegendId} className="theme-options">
          {catThemes.map((theme) => (
            <label className="theme-option" key={theme.id}>
              <input
                checked={preferences.theme === theme.id}
                name="theme"
                onChange={() => onChange({ ...preferences, theme: theme.id })}
                type="radio"
                value={theme.id}
              />
              <span className="theme-swatch" style={{ '--coat': theme.coat, '--eye': theme.eyes } as CSSProperties} />
              <span>{theme.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
