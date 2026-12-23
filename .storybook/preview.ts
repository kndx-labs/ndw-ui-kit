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
      test: 'error',
      context: {
        exclude: ['sb-debug-panel'],
      },
      config: {
        rules: [
          // a11y-debt: color-contrast skips unfloated labels, select and multi-select placeholders and warning and canceled file item texts: gray text is 4.11:1, warning text 3.58:1
          {
            id: 'color-contrast',
            selector: [
              '*:not(.ndwu-form-field__label:not(.ndwu-form-field__label--floating) > ndwu-floating-label)',
              ':not(.ndwu-select__trigger-text--placeholder)',
              ':not(.ndwu-multi-select__trigger-text--placeholder)',
              ':not(.ndwu-file-item--warning .ndwu-file-item__status)',
              ':not(.ndwu-file-item--warning .ndwu-file-item__error-text)',
              ':not(.ndwu-file-item--canceled .ndwu-file-item__name)',
              ':not(.ndwu-file-item--canceled .ndwu-file-item__status)',
            ].join(''),
          },
          // aria-hidden-focus skips CDK focus-trap anchors by design: they only send focus back into the trap
          {id: 'aria-hidden-focus', selector: '[aria-hidden="true"]:not(.cdk-focus-trap-anchor)'},
          // a11y-debt: aria-progressbar-name skips file item and file upload header progress bars: they have no label
          {
            id: 'aria-progressbar-name',
            selector: [
              '[role="progressbar"]',
              ':not(.ndwu-file-item__progress [role="progressbar"])',
              ':not(.ndwu-file-upload-header__progress [role="progressbar"])',
            ].join(''),
          },
          // a11y-debt: nested-interactive skips the file dropzone: it is a role="button" with a button inside
          {id: 'nested-interactive', selector: '*:not(.ndwu-file-dropzone)'},
        ],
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
