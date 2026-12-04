import { useId, useRef, type KeyboardEvent, type MouseEvent } from 'react';
import { Settings as SettingsIcon, X } from 'lucide-react';
import { config } from '../../config';
import { t } from '../../i18n';
import { formatCount } from '../../i18n/format';
import type { Settings } from '../../storage/settings';
import { useSettings } from './useSettings';
import styles from './SettingsMenu.module.css';

/**
 * "Налаштування": an icon button in the header that opens a modal window over the page (a
 * sheet from the bottom on phones). A choice applies at once, there is no "Save": the forecast
 * reloads in the new units. Closes by ×, Escape, or a click outside; focus goes back to the
 * button. The native <dialog> keeps focus inside and the page inert while it is open.
 */
export function SettingsMenu() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const { settings, update, isPersistent } = useSettings();
  const { settings: choices } = config;

  const close = () => dialogRef.current?.close();

  // Browsers close a modal dialog on Escape themselves; handled here too, so it never depends
  // on that (and on a second Escape some browsers would skip the close event).
  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    close();
  };

  // A click on the backdrop lands on the <dialog> itself: its content fills it edge to edge.
  const closeOnBackdrop = (event: MouseEvent) => {
    if (event.target === dialogRef.current) close();
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={styles.toggle}
        aria-label={t.settings.open}
        aria-haspopup="dialog"
        title={t.settings.open}
        onClick={() => dialogRef.current?.showModal()}
      >
        <SettingsIcon className={styles.icon} aria-hidden focusable={false} />
      </button>
      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={titleId}
        onKeyDown={closeOnEscape}
        onClick={closeOnBackdrop}
        onClose={() => buttonRef.current?.focus()}
      >
        <div className={styles.content}>
          <div className={styles.header}>
            <h2 id={titleId} className={styles.title}>
              {t.settings.title}
            </h2>
            <button
              type="button"
              className={styles.close}
              aria-label={t.settings.close}
              title={t.settings.close}
              onClick={close}
            >
              <X className={styles.icon} aria-hidden focusable={false} />
            </button>
          </div>
          <div className={styles.groups}>
            <Choice
              legend={t.settings.temperature}
              name="temperatureUnit"
              options={choices.temperatureUnits}
              value={settings.temperatureUnit}
              label={(unit) => t.settings.temperatureUnits[unit]}
              onChange={update}
            />
            <Choice
              legend={t.settings.windSpeed}
              name="windSpeedUnit"
              options={choices.windSpeedUnits}
              value={settings.windSpeedUnit}
              label={(unit) => t.units.windSpeed[unit]}
              onChange={update}
            />
            <Choice
              legend={t.settings.precipitation}
              name="precipitationUnit"
              options={choices.precipitationUnits}
              value={settings.precipitationUnit}
              label={(unit) => t.settings.precipitationUnits[unit]}
              onChange={update}
            />
            <Choice
              legend={t.settings.days}
              name="days"
              options={choices.days}
              value={settings.days}
              label={(count) => formatCount(count, t.settings.dayOption)}
              onChange={update}
            />
            <Choice
              legend={t.settings.hours}
              name="hours"
              options={choices.hours}
              value={settings.hours}
              label={(count) => formatCount(count, t.settings.hourOption)}
              onChange={update}
            />
          </div>
          {!isPersistent && <p className={styles.warning}>{t.settings.notPersistent}</p>}
        </div>
      </dialog>
    </>
  );
}

interface ChoiceProps<K extends keyof Settings> {
  legend: string;
  name: K;
  options: readonly Settings[K][];
  value: Settings[K];
  label: (option: Settings[K]) => string;
  onChange: (change: Partial<Settings>) => void;
}

/** One setting as a row of equal-width radio buttons: all options visible at once. */
function Choice<K extends keyof Settings>({
  legend,
  name,
  options,
  value,
  label,
  onChange,
}: ChoiceProps<K>) {
  const groupName = useId();
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.options}>
        {options.map((option) => (
          <label key={String(option)} className={styles.option}>
            <input
              type="radio"
              className="visually-hidden"
              name={groupName}
              checked={option === value}
              onChange={() => onChange({ [name]: option })}
            />
            <span className={styles.pill}>{label(option)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
