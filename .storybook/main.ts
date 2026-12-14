import type {StorybookConfig} from '@storybook/angular';

const IS_DARK_URL = `new URLSearchParams(location.search).get('globals')?.split(';').includes('theme:dark')`;

const config: StorybookConfig = {
  stories: [
    '../src/storybook/**/*.mdx',
    '../src/storybook/**/*.stories.ts',
    '../src/lib/**/*.stories.ts',
    '../src/charts/**/*.stories.ts',
  ],
  addons: [
    './addons/angular-manifest/preset.ts',
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-themes',
    '@storybook/addon-mcp',
  ],
  framework: {
    name: '@storybook/angular',
    options: {},
  },
  staticDirs: [
    {from: '../src/lib/assets', to: '/assets'},
    {from: '../src/storybook/assets', to: '/sb-assets'},
  ],
  core: {
    disableTelemetry: true,
  },
  features: {
    angularFilterNonInputControls: true,
    componentsManifest: true,
  },
  managerHead: (head) => `${head}
    <script>
      if (${IS_DARK_URL}) {
        document.documentElement.style.colorScheme = 'dark';
      }
    </script>
  `,
  previewHead: (head) => `${head}
    <style>
      html.ndwu-theme-dark,
      html.ndwu-theme-dark body,
      html.ndwu-theme-dark .sb-wrapper,
      html.ndwu-theme-dark .sb-preparing-story,
      html.ndwu-theme-dark .sb-preparing-docs {
        background-color: var(--ndwu-color-gray-0) !important;
      }
    </style>
    <script>
      if (${IS_DARK_URL}) {
        document.documentElement.classList.add('ndwu-theme-dark');
      }
    </script>
  `,
};

export default config;
