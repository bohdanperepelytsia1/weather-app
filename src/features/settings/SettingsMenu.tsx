import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Settings as SettingsIcon } from 'lucide-react';
import { config } from '../../config';
import { t } from '../../i18n';
import { formatCount } from '../../i18n/format';
import type { Settings } from '../../storage/settings';
import { useSettings } from './useSettings';
import styles from './SettingsMenu.module.css';

/**
 * "Налаштування": a button in the header that opens a panel of choices. A choice applies at
 * once (no "Save"): the forecast reloads in the new units. Escape closes the panel and returns
 * focus to the button.
 */
export function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { settings, update, isPersistent } = useSettings();
  const { settings: choices } = config;

  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    setOpen(false);
    buttonRef.current?.focus();
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <SettingsIcon className={styles.icon} aria-hidden="true" />
        {t.settings.open}
      </button>
      <div id={panelId} className={styles.panel} hidden={!open} onKeyDown={closeOnEscape}>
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
        {!isPersistent && <p className={styles.warning}>{t.settings.notPersistent}</p>}
      </div>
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

/** One setting as a row of radio buttons that look like pills: all options visible at once. */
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
