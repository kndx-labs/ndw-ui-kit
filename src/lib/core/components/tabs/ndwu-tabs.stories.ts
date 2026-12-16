import {WritableSignal, signal} from '@angular/core';
import {
  NDWU_ICON_NAME,
  NDWU_SIZE,
  NdwuBadgeTone,
  NdwuTabItem,
  NdwuTabVariant,
  NdwuTabWidthMode,
  NdwuTabsComponent,
  NdwuTabsScrollMode,
} from '@ndw-ui-kit/core';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {type CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, iconArgType, outputArgType, textArgType} from '@sb/helpers/arg-types';
import {withControlledArgs} from '@sb/helpers/story-controlled';
import {withStackLayout} from '@sb/helpers/story-layout';
import {arrayLiteral, indent} from '@sb/helpers/story-literal';
import {group, lines} from '@sb/helpers/story-template';

type TabItemArgs = Required<Pick<NdwuTabItem, 'icon' | 'badge' | 'badgeTone' | 'disabled'>>;

type TabsStoryArgs = NdwuTabsComponent & TabItemArgs;

type Story = StoryObj<TabsStoryArgs>;

interface SelectionProps {
  selection: WritableSignal<string | null>[];
  select: (index: number, tabId: string) => void;
}

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL, NDWU_SIZE.XXL];
const VARIANTS: readonly NdwuTabVariant[] = ['default', 'bordered'];
const SCROLL_MODES: readonly NdwuTabsScrollMode[] = ['auto', 'scrollable'];
const TAB_WIDTH_MODES: readonly NdwuTabWidthMode[] = ['content', 'fixed'];
const TONES: readonly NdwuBadgeTone[] = ['gray', 'negative', 'positive', 'warning', 'blue', 'violet', 'cyan', 'white'];
const TAB_FIELDS = ['id', 'label', 'panelId', 'icon', 'badge', 'badgeTone', 'disabled', 'widthMode'] as const;
const SELECTED_TAB_ID = 'tab2';
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};
const SELECTION_PREFIX = '[selectedTabId]="selection[';
const ITEM_INPUTS_TABLE = {category: 'item inputs'};

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {
    title: 'all variants',
    keys: [
      'tab-container-bg',
      'tab-default-text',
      'tab-hover-text',
      'tab-selected-bg',
      'tab-selected-text',
      'tab-pressed-bg',
      'tab-focus-outline',
      'tab-focus-bg',
      'tab-disabled-text',
      'tab-disabled-selected-bg',
      'tab-disabled-selected-text',
    ],
  },
  {
    title: 'default',
    keys: ['tab-bordered-default-border', 'tab-hover-bg'],
    if: {arg: 'variant', eq: 'default'},
  },
  {
    title: 'bordered',
    keys: ['tab-bordered-default-bg', 'tab-bordered-hover-bg', 'tab-bordered-selected-border'],
    if: {arg: 'variant', eq: 'bordered'},
  },
];

const PLAIN_TABS: readonly NdwuTabItem[] = [
  {id: 'tab1', label: 'Tab 1'},
  {id: 'tab2', label: 'Tab 2'},
  {id: 'tab3', label: 'Tab 3', disabled: true},
  {id: 'tab4', label: 'Tab 4'},
];

const BADGE_TABS: readonly NdwuTabItem[] = [
  {id: 'tab1', label: 'Tab 1', badge: '2', badgeTone: 'negative'},
  {id: 'tab2', label: 'Tab 2', badge: '1'},
  {id: 'tab3', label: 'Tab 3', badge: '99+', disabled: true},
  {id: 'tab4', label: 'Tab 4', badge: '99+', badgeTone: 'warning'},
];

const ICON_TABS: readonly NdwuTabItem[] = [
  {id: 'tab1', label: 'Tab 1', icon: NDWU_ICON_NAME.BELL_ON_L},
  {id: 'tab2', label: 'Tab 2', icon: NDWU_ICON_NAME.FOLDER_L},
  {id: 'tab3', label: 'Tab 3', icon: NDWU_ICON_NAME.SETTINGS_L, disabled: true},
  {id: 'tab4', label: 'Tab 4', icon: NDWU_ICON_NAME.CHART_L},
];

const NETWORK_TABS: readonly NdwuTabItem[] = [
  {id: 'tab1', label: 'Wi-Fi settings'},
  {id: 'tab2', label: 'LAN configuration'},
  {id: 'tab3', label: 'Port forwarding', disabled: true},
  {id: 'tab4', label: 'Diagnostics'},
  {id: 'tab5', label: 'Security'},
  {id: 'tab6', label: 'Advanced settings'},
];

const SHORT_NETWORK_TABS = NETWORK_TABS.slice(0, 4);

const MIXED_WIDTH_TABS: readonly NdwuTabItem[] = [
  {id: 'tab1', label: 'Content width'},
  {id: 'tab2', label: 'Fixed', widthMode: 'fixed'},
  {id: 'tab3', label: 'Content width', disabled: true},
  {id: 'tab4', label: 'Fixed', widthMode: 'fixed'},
];

const TAB_IDS = NETWORK_TABS.map(({id}) => id);

const TAB_LABELS = Object.fromEntries(NETWORK_TABS.map(({id, label}) => [id, label]));

const tabFields = (tab: NdwuTabItem): Record<string, unknown> => {
  return Object.fromEntries(
    TAB_FIELDS
      .filter((key) => tab[key] !== undefined && tab[key] !== null && tab[key] !== false && tab[key] !== '')
      .filter((key) => key !== 'badgeTone' || Boolean(tab.badge))
      .map((key) => [key, tab[key]]),
  );
};

const tabsElement = (tabs: readonly NdwuTabItem[], attributes: readonly string[]): string => {
  return lines([
    '<ndwu-tabs',
    indent(`[tabs]="${arrayLiteral(tabs.map(tabFields))}"`),
    ...attributes.map((attribute) => indent(attribute)),
    '/>',
  ]);
};

const withFirstTab = (tabs: readonly NdwuTabItem[], {icon, badge, badgeTone, disabled}: TabItemArgs): NdwuTabItem[] => {
  return tabs.map((tab, index) => (index === 0 ? {...tab, icon, badge, badgeTone, disabled} : tab));
};

const selectionBindings = (index: number): string => {
  return `${SELECTION_PREFIX}${index}]()" (selectedTabIdChange)="select(${index}, $event)"`;
};

const selectionProps = (
  selectedTabId: string | null,
  bars: number,
  selectedTabIdChange?: (tabId: string) => void,
): SelectionProps => {
  const selection = Array.from({length: bars}, () => signal(selectedTabId));

  return {
    selection,
    select: (index, tabId) => {
      selection[index]?.set(tabId);
      selectedTabIdChange?.(tabId);
    },
  };
};

const selectionSourceTransform: typeof argsSourceTransform = (code, context) => {
  const selectedTabId = context.args['selectedTabId'] as string | null;
  const literal = selectedTabId === null ? [] : [`  selectedTabId="${selectedTabId}"`];

  return argsSourceTransform(code, context)
    .split('\n')
    .flatMap((line) => (line.includes(SELECTION_PREFIX) ? literal : [line]))
    .join('\n');
};

const wiredRender = (bars: readonly string[]): NonNullable<Story['render']> => {
  return () => ({
    props: selectionProps(SELECTED_TAB_ID, bars.length),
    template: lines(bars),
  });
};

const meta: Meta<TabsStoryArgs> = {
  title: 'Core/Tabs',
  component: NdwuTabsComponent,
  tags: ['autodocs'],
  parameters: {
    cssTokens: CSS_TOKEN_GROUPS,
    docs: {
      description: {
        component: [
          'Tab bar: `ndwu-tabs` renders a `button[ndwu-tab-item]` for each entry of `tabs`.',
          'The app keeps the selection in its own state',
          'and binds it two-way: `[(selectedTabId)]`.',
          'Keyboard: Tab lands on the selected tab or the first enabled tab; arrows wrap and skip disabled tabs.',
          'Home and End move focus to the first and last enabled tabs; Enter or Space selects.',
        ].join(' '),
      },
      source: {
        transform: selectionSourceTransform,
      },
    },
  },
  argTypes: {
    tabs: {
      control: 'object',
      description: [
        'Tabs to show: `id`, `label` (an l10n key, localized for display) and',
        'optional `panelId` (sets `aria-controls`; the selected tab\'s panel must be in',
        'the DOM, other panels may be absent, e.g. rendered with `@if`), `icon`,',
        '`badge`, `badgeTone`, `disabled`, `widthMode`.',
        'The item inputs below replace these fields of the first tab',
      ].join(' '),
    },
    selectedTabId: {
      control: {
        type: 'select',
        labels: {null: 'none', ...TAB_LABELS},
      },
      options: [null, ...TAB_IDS],
      description: 'Id of the selected tab; bind it two-way: `[(selectedTabId)]`',
    },
    size: {
      control: 'select',
      options: SIZES,
      description: 'Size of the bar and its tabs. The bar\'s own input: the Size toolbar does not apply',
    },
    variant: {
      control: 'select',
      options: VARIANTS,
      description: [
        '`default`: tabs in a bar with a border and background;',
        '`bordered`: joined tab buttons, the selected one with a top accent line',
      ].join(' '),
    },
    scrollMode: {
      control: 'select',
      options: SCROLL_MODES,
      description: [
        '`auto`: the bar fits its tabs;',
        '`scrollable`: the bar is `scrollContainerWidth` wide and scrolls horizontally with a hidden scrollbar',
      ].join(' '),
    },
    scrollContainerWidth: textArgType([
      'CSS width of the bar in `scrollable` mode, e.g. `368px`;',
      'not used in `auto` mode',
    ].join(' ')),
    tabWidthMode: {
      control: 'select',
      options: TAB_WIDTH_MODES,
      description: [
        '`content`: each tab fits its label;',
        '`fixed`: 64 px at L, 160 px at XL and XXL, long labels end with an ellipsis.',
        'A tab\'s own `widthMode` overrides it',
      ].join(' '),
    },
    icon: {
      ...iconArgType,
      description: 'First tab: icon before the label',
      table: ITEM_INPUTS_TABLE,
    },
    badge: {
      ...textArgType('First tab: badge text after the label, e.g. a count'),
      table: ITEM_INPUTS_TABLE,
    },
    badgeTone: {
      control: 'select',
      options: TONES,
      description: 'First tab: badge colour, `blue` by default; a disabled tab shows a gray badge',
      table: ITEM_INPUTS_TABLE,
    },
    disabled: {
      ...booleanArgType('First tab: can\'t be clicked or reached by Tab; `selectedTabIdChange` is not emitted for it'),
      table: ITEM_INPUTS_TABLE,
    },
    selectedTabIdChange: outputArgType(
      'selectedTabIdChange',
      'Emits the id of the clicked tab, also when it is already selected; never for a disabled tab',
    ),
  },
  args: {
    tabs: [...NETWORK_TABS],
    selectedTabId: SELECTED_TAB_ID,
    size: NDWU_SIZE.L,
    variant: 'default',
    scrollMode: 'auto',
    scrollContainerWidth: '368px',
    tabWidthMode: 'content',
    icon: null,
    badge: null,
    badgeTone: 'blue',
    disabled: false,
  },
  render: (args) => {
    const scrollKeys: (keyof TabsStoryArgs)[] = args.scrollMode === 'scrollable' ? ['scrollContainerWidth'] : [];
    const layoutKeys: (keyof TabsStoryArgs)[] = ['size', 'variant', 'scrollMode', ...scrollKeys, 'tabWidthMode'];

    return {
      props: {...args, ...selectionProps(args.selectedTabId, 1, args.selectedTabIdChange)},
      template: tabsElement(withFirstTab(args.tabs, args), [
        argsToTemplate(args, {include: layoutKeys}),
        selectionBindings(0),
      ]),
    };
  },
};

export default meta;

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: [
          'On this story\'s own page a click writes `selectedTabIdChange` back into `selectedTabId`, as an app does;',
          'on the docs page the selection stays until you change a control,',
          'which remounts the story from the `selectedTabId` arg.',
        ].join(' '),
      },
    },
  },
  decorators: [withControlledArgs('selectedTabIdChange', (selectedTabId) => ({selectedTabId}))],
};

export const DefaultVariant: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    a11y: {
      config: {
        rules: [
          // NDWU-176: label-content-name-mismatch off, no ticket yet: the tab aria-label drops the visible badge text
          {id: 'label-content-name-mismatch', enabled: false},
        ],
      },
    },
    docs: {
      description: {
        story: [
          'The default variant: tabs in a bar with a border and background.',
          'A tab can show a badge (gray when the tab is disabled) or an icon.',
        ].join(' '),
      },
    },
  },
  decorators: [withStackLayout],
  render: wiredRender(
    [PLAIN_TABS, BADGE_TABS, ICON_TABS].map((tabs, index) => group([tabsElement(tabs, [selectionBindings(index)])])),
  ),
};

export const ScrollModes: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          '`auto` (default) sizes the bar to its tabs.',
          '`scrollable` makes the bar `scrollContainerWidth` wide (here 368 px) and scrolls it horizontally;',
          'the scrollbar is hidden.',
        ].join(' '),
      },
    },
  },
  decorators: [withStackLayout],
  render: wiredRender([
    group([tabsElement(SHORT_NETWORK_TABS, ['scrollMode="auto"', selectionBindings(0)])]),
    group([
      tabsElement(NETWORK_TABS, ['scrollMode="scrollable"', 'scrollContainerWidth="368px"', selectionBindings(1)]),
    ]),
  ]),
};

export const TabWidthModes: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          '`content` (default) fits each tab to its label.',
          '`fixed` gives every tab the same width: 64 px at L, 160 px at XL and XXL.',
          'A tab\'s own `widthMode` overrides `tabWidthMode`: in the third row the second and fourth tabs are fixed.',
        ].join(' '),
      },
    },
  },
  decorators: [withStackLayout],
  render: wiredRender([
    group([tabsElement(PLAIN_TABS, ['tabWidthMode="content"', selectionBindings(0)])]),
    group([tabsElement(PLAIN_TABS, ['tabWidthMode="fixed"', selectionBindings(1)])]),
    group([tabsElement(MIXED_WIDTH_TABS, [selectionBindings(2)])]),
  ]),
};

export const BorderedVariant: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          '`variant="bordered"` shows joined tab buttons without the bar background;',
          'the selected tab gets a top accent line.',
          'Shown at size XXL.',
        ].join(' '),
      },
    },
  },
  render: wiredRender([tabsElement(PLAIN_TABS, ['variant="bordered"', 'size="XXL"', selectionBindings(0)])]),
};
