import {computed, signal} from '@angular/core';
import {
  NdwuButtonComponent,
  NdwuCheckboxComponent,
  NdwuPopoverAlign,
  NdwuPopoverDirective,
  NdwuPopoverSide,
} from '@ndw-ui-kit/core';
import {Meta, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
import {expect, screen} from 'storybook/test';
import {type CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, textArgType} from '@sb/helpers/arg-types';
import {withStackLayout} from '@sb/helpers/story-layout';
import {group, lines} from '@sb/helpers/story-template';

type Story = StoryObj<NdwuPopoverDirective>;

const SIDES: readonly NdwuPopoverSide[] = ['top', 'right', 'bottom', 'left'];
const ALIGNS: readonly NdwuPopoverAlign[] = ['start', 'center', 'end'];
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {
    title: 'popover',
    keys: ['popover-bg', 'popover-border-color', 'popover-text-color', 'popover-header-text-color'],
  },
  {
    title: 'shape',
    kind: 'text',
    keys: ['popover-border-radius'],
  },
];

const RICH_CONTENT_TEMPLATE = lines([
  `<button
  ndwu-button
  variant="primary"
  label="Open popover"
  [ndwuPopover]="richContent"
  popoverTitle="Important notice"
  [popoverButtons]="[{label: 'Cancel'}, {label: 'Confirm', primary: true}]"
></button>`,
  `<ng-template #richContent>
  <p>This popover contains <strong>formatted content</strong> with rich text support.</p>
  <p>You can include:</p>
  <ul>
    <li>Text paragraphs with <strong>bold</strong> formatting</li>
    <li>Bulleted lists for structured information</li>
    <li>Links to external resources</li>
  </ul>
  <p>The <em>footer</em> provides action buttons for the user to interact with.</p>
</ng-template>`,
]);

const meta: Meta<NdwuPopoverDirective> = {
  title: 'Core/Popover',
  component: NdwuPopoverDirective,
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [NdwuButtonComponent, NdwuCheckboxComponent]})],
  parameters: {
    cssTokens: CSS_TOKEN_GROUPS,
    docs: {
      description: {
        component: [
          'Panel that opens on click next to its host: text or template content,',
          'an optional header with a title and a close button, footer action buttons.',
          'On phones it opens as a bottom sheet. Built on `Popover API/Popover Trigger`'
          + 'with the popover-panel controller.',
        ]
          .join(' '),
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  argTypes: {
    ndwuPopover: textArgType('Body content: a string or a template'),
    popoverTitle: textArgType('Header title; a non-empty title shows the header'),
    popoverShowHeader: booleanArgType('Shows the header also without a title'),
    popoverShowClose: booleanArgType('Shows the close button: in the header, or floating at the top right without one'),
    popoverCloseButtonAriaLabel: textArgType('Accessible name of the close button'),
    popoverButtons: {
      control: 'object',
      description: [
        'Footer buttons `{label, primary?, disabled?, onClick?}`;',
        'an enabled click runs `onClick` and closes the popover.',
        '"Show code" omits them; write `[popoverButtons]="[...]"` yourself (see `RichContent`);',
        'Pass the whole new array to update the buttons reactively: changes to the objects themselves are not detected.',
      ]
        .join(' '),
    },
    popoverSide: {
      control: 'select',
      options: SIDES,
      description: [
        'Preferred side on desktop; falls back to the opposite side, then to the cross axis.',
        'A preview narrower than 600 px (portrait) or 960 px (landscape) gets a bottom sheet',
      ]
        .join(' '),
      table: {defaultValue: {summary: '\'bottom\''}},
    },
    popoverAlign: {
      control: 'select',
      options: ALIGNS,
      description: 'Alignment along the side on desktop',
      table: {defaultValue: {summary: '\'center\''}},
    },
    showDelay: {
      control: false,
      description: 'Delay before opening, in ms, for hover and focus triggers',
      table: {defaultValue: {summary: '0'}},
    },
    hideDelay: {
      control: false,
      description: 'Delay before closing, in ms, for hover and focus triggers',
      table: {defaultValue: {summary: '150'}},
    },
    triggerOn: {
      control: false,
      description: 'What opens the popover. See Popover API/Popover Trigger',
      table: {defaultValue: {summary: '\'click\''}},
    },
    popoverClass: {
      control: false,
      description: 'CSS class(es) of the overlay pane',
      table: {defaultValue: {summary: '\'ndwu-popover\''}},
    },
    popoverTrapFocus: {
      control: false,
      description: 'Keeps Tab inside the popover',
      table: {defaultValue: {summary: 'true'}},
    },
    getProviders: {
      table: {disable: true},
    },
  },
  args: {
    ndwuPopover: 'This is a popover with helpful information about the feature.',
    popoverTitle: 'Help',
    popoverShowHeader: false,
    popoverShowClose: true,
    popoverCloseButtonAriaLabel: 'Close',
    popoverButtons: [],
    popoverSide: 'bottom',
    popoverAlign: 'center',
  },
  render: (args) => {
    return {
      props: args,
      template: `<button ndwu-button variant="secondary" label="Help" ${argsToTemplate(args)}></button>`,
    };
  },
};

export default meta;

export const Default: Story = {};

export const Simple: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: 'Text only. Without a title the close button floats at the top right.',
      },
    },
  },
  render: () => {
    return {
      template: `
        <button
          ndwu-button
          variant="secondary"
          label="Help"
          ndwuPopover="Port forwarding enables remote access to devices on your local network from the internet."
        >
        </button>
      `,
    };
  },
};

export const RichContent: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story:
          'A template as the body, a title and footer buttons. A footer click runs the button\'s `onClick` and closes the popover.',
      },
    },
  },
  render: () => {
    return {
      template: RICH_CONTENT_TEMPLATE,
    };
  },
};

export const ReactiveButtons: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: 'The checkbox enables the primary footer button while the popover stays open.',
      },
    },
  },
  render: () => {
    const enabled = signal(false);
    const buttons = computed(() => [{label: 'Save', primary: true, disabled: !enabled()}]);

    return {
      props: {enabled, buttons},
      template: lines([
        `<button
  ndwu-button
  variant="secondary"
  label="Open popover"
  [ndwuPopover]="body"
  popoverTitle="Reactive action"
  [popoverButtons]="buttons()"
>
</button>`,
        `<ng-template #body>
  <ndwu-checkbox
    label="Enable primary action"
    [checked]="enabled()"
    (checkedChange)="enabled.set($event)"
  />
</ng-template>`,
      ]),
    };
  },
};

export const Positions: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    layout: 'centered',
    docs: {
      description: {
        story: [
          'Desktop positions: `popoverSide` picks the side, `popoverAlign` the alignment along it.',
          'Without room the popover moves to the opposite side, then to the cross axis.',
          'A preview narrower than 600 px (portrait) or 960 px (landscape) opens a bottom sheet for every button.',
        ]
          .join(' '),
      },
    },
  },
  decorators: [withStackLayout],
  render: () => {
    return {
      template: lines(
        SIDES.map((side) => {
          return group(
            ALIGNS.map((align) => {
              return `<button ndwu-button variant="secondary" label="${side} / ${align}" ndwuPopover="Popover on the ${side} side, ${align} aligned." popoverSide="${side}" popoverAlign="${align}"></button>`;
            }),
          );
        }),
      ),
    };
  },
};

export const OpenedForAccessibility: Story = {
  ...RichContent,
  tags: ['!autodocs'],
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    a11y: {
      config: {
        rules: [
          // NDWU-176: aria-dialog-name off, no ticket yet: the dialog is not linked to its title and has no label input
          {id: 'aria-dialog-name', enabled: false},
          // aria-hidden-focus skips CDK focus-trap anchors by design: they only send focus back into the trap
          {id: 'aria-hidden-focus', selector: '[aria-hidden="true"]:not(.cdk-focus-trap-anchor)'},
        ],
      },
    },
  },
  play: async ({canvas, userEvent}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Open popover'}));
    await expect(await screen.findByRole('dialog')).toBeVisible();
    await expect(await screen.findByText('Important notice')).toBeVisible();
  },
};
