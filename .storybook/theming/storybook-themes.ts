import type {Globals} from 'storybook/internal/types';
import {type ThemeVars, create} from 'storybook/theming';

const BRAND = {
  brandTitle: 'NDW UI Kit',
  colorSecondary: '#007bbe',
};

const STORYBOOK_THEMES: Record<'light' | 'dark', ThemeVars> = {
  light: create({base: 'light', ...BRAND, brandImage: 'sb-assets/logo.svg'}),
  dark: create({base: 'dark', ...BRAND, appPreviewBg: '#1e2533', brandImage: 'sb-assets/logo-dark.svg'}),
};

export const urlGlobals = (search: string): Globals => {
  const entries = (new URLSearchParams(search).get('globals') ?? '').split(';');

  const pairs = entries.map((entry): [string, string] => {
    const [name = '', value = ''] = entry.split(':');

    return [name, value];
  });

  return Object.fromEntries<string>(pairs.filter(([name, value]) => name && value));
};

export const storybookTheme = (globals: Globals | undefined): ThemeVars => {
  return globals?.['theme'] === 'dark' ? STORYBOOK_THEMES.dark : STORYBOOK_THEMES.light;
};
