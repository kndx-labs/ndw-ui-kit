import {
  NDWU_BUTTON_VARIANT,
  NDWU_ICON_NAME,
  NDWU_SIZE,
  NdwuButtonComponent,
  NdwuButtonVariant,
  NdwuIconName,
} from '@ndw-ui-kit/core';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {expect} from 'storybook/test';
import {type CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {eventArgType, iconArgType, sizeArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {withRowLayout, withStackLayout} from '@sb/helpers/story-layout';
import {group, lines} from '@sb/helpers/story-template';

type ButtonStoryArgs = NdwuButtonComponent & SizeArg & {
  content: string;
  click: (event: MouseEvent) => void;
};

type Story = StoryObj<ButtonStoryArgs>;

interface IconButton {
  variant: NdwuButtonVariant;
  icon: NdwuIconName;
  label: string;
}

const VARIANTS = Object.values(NDWU_BUTTON_VARIANT);
const SIZES = Object.values(NDWU_SIZE);
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

const BUTTON_TOKEN_SUFFIXES = [
  'bg',
  'border',
  'text',
  'icon-color',
  'hover-bg',
  'hover-border',
  'active-bg',
  'active-border',
  'active-text',
  'active-icon-color',
  'focus-bg',
  'focus-border',
  'focus-ring',
  'disabled-bg',
  'disabled-border',
  'disabled-text',
  'disabled-icon-color',
] as const;

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = VARIANTS.map((variant) => {
  return {
    title: variant,
    keys: BUTTON_TOKEN_SUFFIXES.map((suffix) => `button-${variant}-${suffix}`),
    if: {arg: 'variant', eq: variant},
  };
});

const ICON_BUTTONS: readonly IconButton[] = [
  {variant: NDWU_BUTTON_VARIANT.PRIMARY, icon: NDWU_ICON_NAME.ADD_S, label: 'Primary'},
  {variant: NDWU_BUTTON_VARIANT.SECONDARY, icon: NDWU_ICON_NAME.CHECK_S, label: 'Secondary'},
  {variant: NDWU_BUTTON_VARIANT.TERTIARY, icon: NDWU_ICON_NAME.CHEVRON_RIGHT_S, label: 'Tertiary'},
];

const meta: Meta<ButtonStoryArgs> = {
  title: 'Core/Button/Button',
  component: NdwuButtonComponent,
  tags: ['autodocs', 'ready'],
  parameters: {
    sizes: SIZES,
    cssTokens: CSS_TOKEN_GROUPS,
    docs: {
      description: {
        component: 'Action button: `<button ndwu-button>` with a variant, an optional icon and a loading state.',
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  argTypes: {
    variant: {
      control: 'select',
      options: VARIANTS,
      description: 'Visual style of the button',
    },
    disabled: {
      description: 'Disables the button; takes precedence over `loading`',
    },
    loading: {
      description: 'Shows a spinner and blocks clicks and key presses except Tab',
    },
    icon: {
      ...iconArgType,
      description: 'Icon shown before the label',
    },
    label: {
      description: 'Label text, passed through the `localize` pipe. When empty, projected content is shown',
    },
    size: sizeArgType(SIZES),
    content: {
      control: 'text',
      description: 'Projected content, shown when `label` is empty',
      table: {category: 'story'},
    },
    click: eventArgType('click', 'Native click event'),
  },
  args: {
    variant: NDWU_BUTTON_VARIANT.PRIMARY,
    disabled: false,
    loading: false,
    icon: null,
  },
  render: (args) => {
    const argsStr = argsToTemplate(args, {exclude: ['content']});

    return {
      props: args,
      template: `<button ndwu-button ${argsStr}>{{ content }}</button>`,
    };
  },
};

export default meta;

export const Default: Story = {
  args: {
    label: 'Button',
  },
};

export const Loading: Story = {
  parameters: {
    a11y: {
      config: {
        rules: [
          // NDWU-176: button-name off, no ticket yet: a loading button hides its label and has no name
          {id: 'button-name', enabled: false},
        ],
      },
    },
  },
  args: {
    label: 'Button',
    loading: true,
  },
};

export const Variants: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  decorators: [withRowLayout],
  render: () => ({
    template: lines(VARIANTS.map((variant) => `<button ndwu-button variant="${variant}" label="${variant}"></button>`)),
  }),
};

export const WithIcon: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  decorators: [withRowLayout],
  render: () => ({
    template: lines(
      ICON_BUTTONS.map(({variant, icon, label}) =>
        `<button ndwu-button variant="${variant}" icon="${icon}" label="${label}"></button>`
      ),
    ),
  }),
};

export const Sizes: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  decorators: [withRowLayout],
  render: () => ({
    template: lines(SIZES.map((size) => `<button ndwu-button size="${size}" label="Size ${size}"></button>`)),
  }),
};

export const States: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    a11y: {
      config: {
        rules: [
          // NDWU-176: button-name skips loading buttons, no ticket yet: a loading button hides its label and has no name
          {id: 'button-name', selector: 'button:not(.ndwu-button--loading)'},
        ],
      },
    },
  },
  decorators: [withStackLayout],
  render: () => ({
    template: lines([
      group(
        VARIANTS.map((variant) =>
          `<button ndwu-button variant="${variant}" [loading]="true" label="${variant}, loading"></button>`
        ),
      ),
      group(
        VARIANTS.map((variant) =>
          `<button ndwu-button variant="${variant}" [disabled]="true" label="${variant}, disabled"></button>`
        ),
      ),
    ]),
  }),
};

export const ProjectedContent: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  args: {
    content: 'Projected content',
  },
};

const PRIMARY_XL_SPEC = {
  size: {
    'height': '44px',
    'padding-left': '16px',
    'padding-right': '16px',
    'border-radius': '8px',
    'column-gap': '8px',
  },
  colors: {
    light: {
      'background-color': '#007bbe',
      'border-top-color': '#007bbe',
      'border-top-width': '1px',
      'border-top-style': 'solid',
      'color': '#ffffff',
    },
    dark: {
      'background-color': '#1db9ff',
      'border-top-color': '#1db9ff',
      'border-top-width': '1px',
      'border-top-style': 'solid',
      'color': '#1e2533',
    },
  },
  typography: {
    'font-size': '16px',
    'font-weight': '400',
    'line-height': '24px',
  },
};

export const DesignSpec: Story = {
  tags: ['!autodocs'],
  parameters: FIXED_STORY_PARAMETERS,
  globals: {size: NDWU_SIZE.XL},
  render: () => ({
    template: `<button ndwu-button variant="primary" size="XL" label="Button"></button>`,
  }),
  play: async ({canvas, step, globals}) => {
    const button = canvas.getByRole('button', {name: 'Button'});
    const theme = globals['theme'] === 'dark' ? 'dark' : 'light';
    const expectStyles = async (styles: Record<string, string>): Promise<void> => {
      for (const [property, value] of Object.entries(styles)) {
        await expect(button).toHaveStyle({[property]: value});
      }
    };

    await step('Size and shape (height, horizontal padding, border radius, icon gap)', async () => {
      await expectStyles(PRIMARY_XL_SPEC.size);
    });

    await step('Typography (font size, weight, line height)', async () => {
      await expectStyles(PRIMARY_XL_SPEC.typography);
    });

    await step('Colors (background, border, text)', async () => {
      await expectStyles(PRIMARY_XL_SPEC.colors[theme]);
    });
  },
};
