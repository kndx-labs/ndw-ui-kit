import {DecoratorHelpers} from '@storybook/addon-themes';
import {Decorator} from '@storybook/angular';

type ThemeName = 'light' | 'dark';

const THEME_NAMES: readonly ThemeName[] = ['light', 'dark'];
const DEFAULT_THEME: ThemeName = 'light';

const NO_TRANSITIONS_CLASS = 'sb-no-transitions';

const THEME_CLASSES: Record<ThemeName, string> = {
  light: 'ndwu-theme-light',
  dark: 'ndwu-theme-dark',
};

const isThemeName = (value: unknown): value is ThemeName => {
  return THEME_NAMES.some((name) => name === value);
};

const applyBodyTheme = (themeName: ThemeName): void => {
  [document.documentElement, document.body].forEach(({classList}) => {
    THEME_NAMES.forEach((name) => classList.toggle(THEME_CLASSES[name], name === themeName));
  });
};

const suppressTransitionsUntilPainted = (): void => {
  const root = document.documentElement;

  root.classList.add(NO_TRANSITIONS_CLASS);
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove(NO_TRANSITIONS_CLASS)));
};

let renderedStoryId: string | null = null;

DecoratorHelpers.initializeThemeState([...THEME_NAMES], DEFAULT_THEME);

export const withTheme: Decorator = (storyFn, context) => {
  const selected = DecoratorHelpers.pluckThemeFromContext(context);

  if (context.id !== renderedStoryId) {
    renderedStoryId = context.id;
    suppressTransitionsUntilPainted();
  }

  applyBodyTheme(isThemeName(selected) ? selected : DEFAULT_THEME);

  return storyFn();
};
