import {NDWU_ICON_NAME, NDWU_SIZE, NdwuTimingButtonComponent} from '@ndw-ui-kit/core';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {type CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {eventArgType, iconArgType, outputArgType, sizeArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {withRowLayout} from '@sb/helpers/story-layout';
import {lines} from '@sb/helpers/story-template';

type TimingButtonStoryArgs = NdwuTimingButtonComponent & SizeArg & {
  click: (event: MouseEvent) => void;
};

type Story = StoryObj<TimingButtonStoryArgs>;

const SIZES = Object.values(NDWU_SIZE);
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {
    title: 'primary',
    keys: [
      'timing-button-primary-fill-bg',
      'timing-button-primary-bg',
      'timing-button-primary-text',
      'timing-button-primary-icon-color',
      'timing-button-primary-hover-bg',
      'timing-button-primary-hover-fill-bg',
      'timing-button-primary-active-bg',
      'timing-button-primary-focus-bg',
      'timing-button-primary-focus-border',
      'timing-button-primary-focus-outline',
      'timing-button-primary-disabled-bg',
      'timing-button-primary-disabled-text',
      'timing-button-primary-disabled-icon-color',
      'timing-button-primary-preloading-bg',
      'timing-button-primary-preloading-text',
      'timing-button-primary-loading-bg',
    ],
  },
  {
    title: 'width (when the width input is empty)',
    kind: 'text',
    keys: ['timing-button-width'],
  },
];

const meta: Meta<TimingButtonStoryArgs> = {
  title: 'Core/Button/Timing Button',
  component: NdwuTimingButtonComponent,
  tags: ['autodocs'],
  parameters: {
    sizes: SIZES,
    cssTokens: CSS_TOKEN_GROUPS,
    docs: {
      description: {
        component: 'Button with a countdown that ends on user click or timeout.',
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  argTypes: {
    leftText: {
      description: 'Text shown before the countdown; passed through the `localize` pipe',
    },
    rightText: {
      description: 'Text shown after the countdown; passed through the `localize` pipe',
    },
    duration: {
      control: 'number',
      description: 'Countdown duration in seconds. Read when the countdown starts, resumes after `loading`, or restarts after `disabled`; a change while counting applies only then.',
    },
    width: {
      description: 'CSS width of the button',
    },
    icon: {
      ...iconArgType,
      description: 'Icon shown instead of text',
    },
    disabled: {
      description: 'Disables the button and resets the countdown',
    },
    loading: {
      description: 'Shows a spinner and pauses the countdown',
    },
    size: sizeArgType(SIZES),
    timerEnded: outputArgType(
      'timerEnded',
      'Emits `\'user\'` on click or `\'timeout\'` when the countdown reaches zero',
    ),
    click: eventArgType('click', 'Native click event; also emitted when the countdown times out'),
  },
  args: {
    leftText: 'Confirm',
    rightText: 's',
    duration: 15,
    width: null,
    icon: null,
    disabled: false,
    loading: false,
    size: undefined,
  },
  render: (args) => {
    const argsStr = argsToTemplate(args, {exclude: ['duration']});
    const durationBinding = args.duration === null || args.duration === undefined ? '' : `[duration]="${args.duration}"`;
    const templateArgs = [durationBinding, argsStr].filter(Boolean).join('\n          ');

    return {
      props: args,
      template: `
        <button
          ndwu-timing-button
          ${templateArgs}
        >
        </button>`,
    };
  },
};

export default meta;

export const Default: Story = {
  parameters: {
    a11y: {
      config: {
        rules: [
          // NDWU-190: color-contrast off until the active background meets 4.5:1
          {id: 'color-contrast', enabled: false},
        ],
      },
    },
  },
};

export const Idle: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    a11y: {
      config: {
        rules: [
          // NDWU-190: color-contrast off until the idle background meets 4.5:1
          {id: 'color-contrast', enabled: false},
        ],
      },
    },
  },
  render: () => {
    return {
      template: `
        <button
          ndwu-timing-button
          leftText="Confirm"
          [duration]="0"
        >
        </button>`,
    };
  },
};

export const States: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    a11y: {
      config: {
        rules: [
          // NDWU-190: button-name skips the loading button until its label stays in the accessibility tree
          {id: 'button-name', selector: 'button:not(.ndwu-timing-button--loading)'},
        ],
      },
    },
  },
  decorators: [withRowLayout],
  render: () => {
    return {
      template: lines([
        `<button
          ndwu-timing-button
          leftText="Disabled"
          [duration]="0"
          [disabled]="true"
        >
        </button>`,
        `<button
          ndwu-timing-button
          leftText="Loading"
          [duration]="0"
          [loading]="true"
        >
        </button>`,
      ]),
    };
  },
};

export const Sizes: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    a11y: {
      config: {
        rules: [
          // NDWU-190: color-contrast off until the idle background meets 4.5:1
          {id: 'color-contrast', enabled: false},
        ],
      },
    },
  },
  decorators: [withRowLayout],
  render: () => {
    return {
      template: lines(
        SIZES.map((size) => {
          return `
            <button
              ndwu-timing-button
              size="${size}"
              leftText="Size ${size}"
              [duration]="0"
            >
            </button>`;
        }),
      ),
    };
  },
};

export const WithIcon: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  render: () => {
    return {
      template: `
        <button
          ndwu-timing-button
          icon="${NDWU_ICON_NAME.ADD_S}"
          [duration]="0"
          aria-label="Confirm"
        >
        </button>`,
    };
  },
};
