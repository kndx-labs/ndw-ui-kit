import {setCompodocJson} from '@storybook/addon-docs/angular';
import {Preview, applicationConfig} from '@storybook/angular';
import {localeGlobalType, localeInitialGlobal, withLocale} from './decorators/with-locale.decorator';
import {sizeGlobalType, sizeInitialGlobal, withSize, withSizeProviderImport} from './decorators/with-size.decorator';
import {withTheme} from './decorators/with-theme.decorator';
import {withCssTokens} from './decorators/with-css-tokens.decorator';
import {CssTokensDocsPage} from './addons/css-tokens/docs-block';
import {
  debugGlobalTypes,
  debugInitialGlobals,
  withDebugPanelImport,
  withInteractionPanel,
  withTapAreas,
} from './decorators/with-debug.decorator';
import {withLiveSource} from './decorators/with-live-source.decorator';
import docJson from './documentation.json';
import {STORYBOOK_PROVIDERS} from './providers';
import {ThemedDocsContainer} from './theming/themed-docs-container';

setCompodocJson(docJson);

const preview: Preview = {
  decorators: [
    applicationConfig({providers: STORYBOOK_PROVIDERS}),
    withLocale,
    withSizeProviderImport,
    withDebugPanelImport,
    withSize,
    withInteractionPanel,
    withCssTokens,
    withTheme,
    withTapAreas,
    withLiveSource,
  ],
  globalTypes: {
    ...localeGlobalType,
    ...sizeGlobalType,
    ...debugGlobalTypes,
  },
  initialGlobals: {
    ...localeInitialGlobal,
    ...sizeInitialGlobal,
    ...debugInitialGlobals,
    backgrounds: {value: 'surface'},
  },
  parameters: {
    options: {
      storySort: {
        order: ['Introduction', 'Guides', 'Registries'],
      },
    },
    controls: {
      expanded: true,
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    docs: {
      container: ThemedDocsContainer,
      page: CssTokensDocsPage,
      codePanel: true,
      source: {
        excludeDecorators: true,
      },
    },
    a11y: {
      test: 'todo',
      context: {
        exclude: ['sb-debug-panel'],
      },
    },
    backgrounds: {
      options: {
        surface: {name: 'Surface', value: 'var(--ndwu-color-gray-0)'},
      },
    },
  },
};

export default preview;
