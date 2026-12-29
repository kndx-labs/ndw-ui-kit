import {NdwuButtonComponent} from '@ndw-ui-kit/core';
import {
  NdwuPopoverTriggerDirective,
  NdwuPopoverTriggerType,
  ndwuCreateDropdownController,
  ndwuCreatePopoverController,
  ndwuCreateTooltipController,
} from '@ndw-ui-kit/core/popover';
import {Meta, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
import {expect, screen} from 'storybook/test';
import {SbContextMenuComponent} from '@sb/demos/context-menu.component';
import contextMenuTemplate from '@sb/demos/context-menu.component.html?raw';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, outputArgType} from '@sb/helpers/arg-types';
import {lines, prepareRawTemplate} from '@sb/helpers/story-template';

const CONTROLLER_FACTORIES = {
  ndwuCreateDropdownController,
  ndwuCreatePopoverController,
  ndwuCreateTooltipController,
};

type ControllerFactoryName = keyof typeof CONTROLLER_FACTORIES;

type PopoverTriggerStoryArgs = Omit<NdwuPopoverTriggerDirective, 'popoverControllerFactory' | 'triggerOn'> & {
  popoverControllerFactory: ControllerFactoryName;
  triggerOn?: NdwuPopoverTriggerType | NdwuPopoverTriggerType[] | undefined;
};

type Story = StoryObj<PopoverTriggerStoryArgs>;

const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

const CONTENT_TEMPLATE = `<ng-template #content>
  <div class="sb-overlay-panel">
    <p>Any template can be the content.</p>
    <button ndwu-button variant="tertiary" label="Action"></button>
  </div>
</ng-template>`;

const meta: Meta<PopoverTriggerStoryArgs> = {
  title: 'Popover API/Popover Trigger',
  component: NdwuPopoverTriggerDirective,
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [NdwuButtonComponent]})],
  parameters: {
    docs: {
      description: {
        component:
          'Low-level directive that opens any content (template, component or string) in an overlay on click, hover, focus or `open()`. The controller factory decides the overlay: dropdown, popover panel or tooltip. The content brings its own panel. `ndwuPopover` and `ndwuTooltip` are built on it. The directive adds no ARIA: set `aria-haspopup` and `aria-expanded` on the host. Get the directive instance with `#trigger="ndwuPopoverTrigger"` and bind `[attr.aria-expanded]="trigger.isOpen()"`; the same reference gives `open()`, `close()` and `toggle()` in the template (see `ContextMenu`).',
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  argTypes: {
    popoverControllerFactory: {
      control: 'select',
      options: Object.keys(CONTROLLER_FACTORIES),
      description:
        'Overlay controller factory; takes precedence over the `NDWU_POPOVER_CONTROLLER_FACTORY` token. Read once, on the first open',
    },
    triggerOn: {
      control: {
        type: 'select',
        labels: {undefined: 'default (click)'},
      },
      options: [undefined, 'click', 'hover', 'focus'],
      description:
        'What opens the overlay; `manual` opens it only through `open()` or `toggle()` (see `ContextMenu`). With the dropdown controller a hover trigger needs `popoverCloseOnOriginClick` `false`, otherwise the backdrop makes the overlay flicker',
      table: {defaultValue: {summary: '\'click\''}},
    },
    showDelay: {
      control: 'number',
      description: 'Delay before opening, in ms; hover and focus triggers only',
      table: {defaultValue: {summary: '0'}},
    },
    hideDelay: {
      control: 'number',
      description: 'Delay before closing, in ms; hover and focus triggers only',
      table: {defaultValue: {summary: '150'}},
    },
    popoverMinWidth: {
      control: 'number',
      description:
        'Minimum width of the overlay pane on desktop, in px; dropdown controller only (never below the host width). The popover-panel and tooltip controllers ignore it. For content to follow it, give the pane a class with `> ndwu-popover-host { flex: 1 1 auto; }` or give the content its own `min-width`',
    },
    popoverTrapFocus: {
      ...booleanArgType('Keeps Tab inside the overlay and focuses its first focusable element'),
      table: {defaultValue: {summary: 'false'}},
    },
    popoverCloseOnOriginClick: booleanArgType(
      'Click trigger: a pointer click on the host closes the overlay; Enter and Space still toggle. With the dropdown controller on desktop `false` also removes the backdrop. With a hover trigger the story forces `false`, so the control has no effect there',
    ),
    showOnTap: booleanArgType('Hover trigger: lets the hover that a tap emulates on touch devices open the overlay'),
    disabled: booleanArgType('Blocks opening; on `ndwu-button` the same binding also disables the button'),
    ndwuPopoverTrigger: {
      control: false,
      description:
        'Content: a template, a component class or a string. The stories wrap it in `.sb-overlay-panel`, a Storybook stand-in for your app\'s panel styles',
    },
    popoverContext: {
      control: false,
      description: 'Context of a template content (`let-` variables)',
    },
    popoverProviders: {
      control: false,
      description: 'DI providers for the content',
    },
    popoverClass: {
      control: false,
      description: 'CSS class(es) of the overlay pane',
      table: {defaultValue: {summary: 'none'}},
    },
    opened: outputArgType('opened', 'Emits after the overlay opens'),
    closed: outputArgType('closed', 'Emits after the overlay closes'),
  },
  args: {
    popoverControllerFactory: 'ndwuCreateDropdownController',
    triggerOn: undefined,
    showDelay: 0,
    hideDelay: 150,
    popoverMinWidth: 0,
    popoverTrapFocus: false,
    popoverCloseOnOriginClick: true,
    showOnTap: false,
    disabled: false,
  },
  render: (args) => {
    const hoverTrigger = Array.isArray(args.triggerOn) ? args.triggerOn.includes('hover') : args.triggerOn === 'hover';
    const closeOnOriginClickBinding = hoverTrigger ? '\n  [popoverCloseOnOriginClick]="false"' : '';
    const exclude: (keyof PopoverTriggerStoryArgs)[] = hoverTrigger
      ? ['popoverControllerFactory', 'popoverCloseOnOriginClick']
      : ['popoverControllerFactory'];

    return {
      props: {...args, ...CONTROLLER_FACTORIES},
      template: lines([
        `<button
  #trigger="ndwuPopoverTrigger"
  ndwu-button
  variant="secondary"
  label="Open popover"
  popoverClass="sb-overlay-pane"
  [attr.aria-expanded]="trigger.isOpen()"
  [ndwuPopoverTrigger]="content"
  [popoverControllerFactory]="${args.popoverControllerFactory}"${closeOnOriginClickBinding}
  ${argsToTemplate(args, {exclude})}
></button>`,
        CONTENT_TEMPLATE,
      ]),
    };
  },
};

export default meta;

export const Default: Story = {};

export const ContextMenu: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: lines([
          'Right-click a target, or focus it and press the ContextMenu key or Shift + F10 (Ctrl + Enter on a Mac, which has no ContextMenu key), to open a menu at the pointer: `triggerOn="manual"` and `open()` with `originPoint`.',
          '',
          '- **Factory input:** the first target passes the factory through `[popoverControllerFactory]`.',
          '- **Factory token:** the second target gets it from `NDWU_POPOVER_CONTROLLER_FACTORY` in the component `providers`, the path `hostDirectives` wrappers such as `ndwuTooltip` use, because a wrapper directive can\'t set an input of its own host directive. The token covers the whole template; where both are set, the input wins.',
          '- **Button:** opens the same menu on click, moves focus into it (`[popoverTrapFocus]="true"`) and stays open on a second click (`[popoverCloseOnOriginClick]="false"`). The directive adds no ARIA, so the button sets `aria-haspopup` itself and binds `aria-expanded` to `isOpen()` of `#buttonTrigger="ndwuPopoverTrigger"`.',
          '- **Keyboard:** Arrow keys, Home and End move between items, Tab cycles inside the menu, Escape closes.',
          '',
          'The class code (`open()`, `providers`, keyboard) is in `.storybook/demos/context-menu.component.ts`.',
        ]),
      },
      source: {
        code: prepareRawTemplate(contextMenuTemplate),
        language: 'html',
      },
    },
  },
  decorators: [moduleMetadata({imports: [SbContextMenuComponent]})],
  render: () => {
    return {
      template: '<sb-context-menu />',
    };
  },
};

export const OpenedContextMenuForAccessibility: Story = {
  ...ContextMenu,
  tags: ['!autodocs'],
  parameters: FIXED_STORY_PARAMETERS,
  play: async ({canvas, userEvent}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Open menu'}));
    await expect(await screen.findByRole('menu')).toBeVisible();
    await expect(await screen.findByRole('menuitem', {name: 'Cut'})).toBeVisible();
  },
};
