'use client';

import { useTheme } from '@payloadcms/ui';
import { Icon, type IconName } from './icons';

type Choice = 'light' | 'dark' | 'auto';

type Option = { value: Choice; label: string; icon: IconName; next: Choice };

const OPTIONS: Record<Choice, Option> = {
  light: { value: 'light', label: 'Light', icon: 'sun', next: 'dark' },
  dark: { value: 'dark', label: 'Dark', icon: 'moon', next: 'auto' },
  auto: {
    value: 'auto',
    label: 'Automatic (follows your computer)',
    icon: 'monitor',
    next: 'light',
  },
};
const CHOICES = [OPTIONS.light, OPTIONS.dark, OPTIONS.auto];

/**
 * Light, dark or automatic, in the studio's sidebar. The same setting as Payload's Account →
 * Theme (a cookie Payload reads), so the studio and Payload's screens always match.
 */
export function ThemeSwitch({ collapsed }: { collapsed: boolean }) {
  const { theme, autoMode, setTheme } = useTheme();
  const current: Choice = autoMode ? 'auto' : theme;
  // Payload's setTheme also takes 'auto' (clears the cookie), though its type says light | dark.
  const choose = (value: Choice) => setTheme(value as 'light' | 'dark');

  if (collapsed) {
    const now = OPTIONS[current];
    const next = OPTIONS[now.next];
    return (
      <button
        type="button"
        onClick={() => choose(next.value)}
        title={`Theme: ${now.label}. Switch to ${next.label.toLowerCase()}`}
        aria-label={`Theme: ${now.label}. Switch to ${next.label.toLowerCase()}`}
        className="mx-auto flex size-9 items-center justify-center rounded-lg text-chrome-text hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-teal-400"
      >
        <Icon name={now.icon} width={18} height={18} />
      </button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="mx-1 flex rounded-lg bg-white/5 p-1 ring-1 ring-white/10"
    >
      {CHOICES.map((choice) => {
        const selected = choice.value === current;
        return (
          <button
            key={choice.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={choice.label}
            title={choice.label}
            onClick={() => choose(choice.value)}
            className={`flex h-7 flex-1 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-teal-400 ${
              selected ? 'bg-white/15 text-white shadow-sm' : 'text-chrome-muted hover:text-white'
            }`}
          >
            <Icon name={choice.icon} width={16} height={16} />
          </button>
        );
      })}
    </div>
  );
}
