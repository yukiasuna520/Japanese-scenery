import { useEffect, useId, useRef } from 'react';
import { JP } from './Furigana.jsx';

const choices = ['auto', 'sakura', 'rain', 'snow', 'off'];

export function WeatherControl({ weather, actual, title, labels, icon, lang }) {
  const group = useId();
  const details = useRef(null);
  const summary = useRef(null);

  useEffect(() => {
    const node = details.current;
    function outside(event) {
      if (node.open && !node.contains(event.target)) node.open = false;
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);

  const testing = weather.selection !== 'auto' && weather.selection !== 'off';

  return (
    <details className="weather-control" ref={details}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !details.current.open) return;
        event.preventDefault();
        event.stopPropagation();
        details.current.open = false;
        summary.current.focus();
      }}
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}>
      <summary className="weather-toggle" ref={summary} aria-label={labels.settings[lang]} title={title} data-mode={weather.selection}>
        {icon}
        <span className="weather-caption"><JP>{testing ? labels[weather.selection][lang] : labels.city[lang]}</JP></span>
      </summary>
      <div className="weather-panel">
        <h2><JP>{labels.settings[lang]}</JP></h2>
        <p className="weather-reading" aria-live="polite"><JP>{labels.city[lang]}</JP> · {actual}</p>
        {testing && <p className="weather-notice"><JP>{labels.testing[lang]}</JP></p>}
        <fieldset>
          <legend className="sr-only">{labels.settings[lang]}</legend>
          {choices.map(choice => (
            <label key={choice}>
              <input type="radio" name={group} value={choice} checked={weather.selection === choice}
                aria-label={labels[choice][lang]} onChange={() => weather.select(choice)} />
              <span><JP>{labels[choice][lang]}</JP></span>
            </label>
          ))}
        </fieldset>
      </div>
    </details>
  );
}