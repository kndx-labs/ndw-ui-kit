import {
  NdwuHeatStripCell,
  NdwuHeatStripComponent,
  NdwuHeatStripLevel,
  NdwuHeatStripMarkerDirective,
  NdwuHeatStripTooltipDirective,
} from '@ndw-ui-kit/charts';
import {Meta, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
import {expect, screen, userEvent} from 'storybook/test';
import {CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, textArgType} from '@sb/helpers/arg-types';
import {withNarrowLayout, withStackLayout} from '@sb/helpers/story-layout';
import {arrayLiteral, indent, literal} from '@sb/helpers/story-literal';
import {lines} from '@sb/helpers/story-template';

interface HeatStripDatum {
  from: string;
  to: string;
  value: number;
}

type HeatStripCell = NdwuHeatStripCell<HeatStripDatum>;

type Story = StoryObj<NdwuHeatStripComponent<HeatStripDatum>>;

const FIXED_STORY_PARAMETERS = {controls: {disable: true}};
const LEVELS: readonly NdwuHeatStripLevel[] = [0, 1, 2, 3, 4, 5];
const LEVEL_LABELS = LEVELS.map((level) => `Level ${level + 1}`);
const NO_DATA_LABEL = 'No data';
const MARKER_LABEL = 'Marked';
const MAIN_AXIS_LABELS = ['00:00', '06:00', '12:00', '18:00', '24:00'];
const NARROW_AXIS_LABELS = ['00:00', '24:00'];

const HOURS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];

const timeAt = (hour: number): string => {
  return hour < 10 ? `0${hour}:00` : `${hour}:00`;
};

const levelAt = (index: number): NdwuHeatStripLevel => {
  return LEVELS[index % LEVELS.length] ?? 0;
};

const DATA_CELLS: readonly HeatStripCell[] = HOURS.map((hour) => ({
  level: levelAt(hour),
  data: {from: timeAt(hour), to: timeAt(hour + 1), value: 12 + ((hour * 17) % 89)},
}));

const LEVEL_CELLS: readonly HeatStripCell[] = DATA_CELLS.map(({level}) => ({level}));
const NARROW_CELLS = LEVEL_CELLS.slice(0, 12);
const NO_DATA_CELLS: readonly HeatStripCell[] = LEVEL_CELLS.slice(0, 8).map(() => ({level: null}));
const MARKER_CELLS: readonly HeatStripCell[] = LEVEL_CELLS.slice(0, 8).map((cell, index) => {
  return index === 2 || index === 6 ? {...cell, marker: true} : cell;
});

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {
    title: 'levels',
    keys: LEVELS.flatMap((level) => [`heat-strip-level-${level}-bg`, `heat-strip-level-${level}-bg-hover`]),
  },
  {
    title: 'cells',
    keys: [
      'heat-strip-no-data-bg',
      'heat-strip-no-data-bg-hover',
      'heat-strip-marker-color',
      'heat-strip-cell-focus-ring',
    ],
  },
  {
    title: 'strip',
    keys: [
      'heat-strip-border-color',
      'heat-strip-axis-color',
      'heat-strip-height',
      'heat-strip-radius',
      'heat-strip-loading-opacity',
    ],
  },
];

const TOOLTIP_TEMPLATE = lines([
  '  <ng-template [ndwuHeatStripTooltip]="loadByHour" let-cell let-index="index">',
  '    <strong>{{ cell.data?.from }}–{{ cell.data?.to }}</strong><br />',
  '    Value: {{ cell.data?.value }}, cell {{ index + 1 }}',
  '  </ng-template>',
]);

const MARKER_TEMPLATE = lines([
  '  <ng-template ndwuHeatStripMarker>',
  '    <span style="font-size: 20px; line-height: 1" aria-hidden="true">•</span>',
  '  </ng-template>',
]);

const heatStrip = (bindings: readonly string[], content?: string): string => {
  const opening = ['<ndwu-heat-strip', ...bindings.map((binding) => indent(binding))].join('\n');

  return content === undefined ? `${opening}\n/>` : `${opening}\n>\n${content}\n</ndwu-heat-strip>`;
};

const COMPONENT_DEFAULTS: Readonly<Record<string, unknown>> = {
  axisLabels: [],
  levelLabels: LEVEL_LABELS,
  noDataLabel: NO_DATA_LABEL,
  markerLabel: MARKER_LABEL,
  emptyLabel: NO_DATA_LABEL,
};

const LITERAL_BINDINGS = ['axisLabels', 'levelLabels'];

const defaultBinding = (name: string, value: unknown): string => {
  if (literal(value) === literal(COMPONENT_DEFAULTS[name])) {
    return '';
  }

  if (LITERAL_BINDINGS.includes(name)) {
    return ` [${name}]="${literal(value)}"`;
  }

  return ` [${name}]="${name}"`;
};

const withoutDefaults = (code: string, names: readonly string[], args: Record<string, unknown>): string => {
  const [name, ...rest] = names;

  return name === undefined
    ? code
    : withoutDefaults(code.split(` [${name}]="${name}"`).join(defaultBinding(name, args[name])), rest, args);
};

const heatStripSourceTransform: typeof argsSourceTransform = (code, context) => {
  return argsSourceTransform(withoutDefaults(code, Object.keys(COMPONENT_DEFAULTS), context.args), context);
};

const intervalLabel = (cell: HeatStripCell, index: number): string => {
  return cell.level === null ? `Interval ${index + 1}, no data` : `Interval ${index + 1}, level ${cell.level + 1}`;
};

const meta: Meta<NdwuHeatStripComponent<HeatStripDatum>> = {
  title: 'Charts/Heat Strip',
  component: NdwuHeatStripComponent,
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [NdwuHeatStripTooltipDirective, NdwuHeatStripMarkerDirective]})],
  parameters: {
    cssTokens: CSS_TOKEN_GROUPS,
    docs: {
      description: {
        component: [
          'Row of cells coloured by level (0–5, or no data), such as load per hour, with optional axis labels.',
          'An `ng-template` whose `[ndwuHeatStripTooltip]` gets the same array as `[cells]` gives one shared tooltip for all cells',
          'and types its context by the cells,',
          '`ng-template ndwuHeatStripMarker` replaces the outline of marked cells.',
          'Arrow keys, Home and End move focus between cells.',
        ].join(' '),
      },
      source: {
        transform: heatStripSourceTransform,
      },
    },
  },
  argTypes: {
    cells: {
      control: 'object',
      description: 'Cells in order: `level` 0–5 or `null` (no data), optional `marker` and `data` for the templates',
    },
    axisLabels: {
      control: 'object',
      description: 'Labels under the strip, spread evenly from start to end; an empty list hides the axis',
    },
    loading: booleanArgType(
      'Dims the cells, takes them out of the tab order and ignores pointer and arrow keys; the strip gets `aria-busy`',
    ),
    ariaLabel: textArgType('Accessible name of the strip, passed through the `localize` pipe'),
    cellLabel: {
      control: false,
      description: [
        '`(cell, index) => string`: accessible name of each cell instead of the level and marker labels;',
        'see Custom Cell Label',
      ].join(' '),
    },
    levelLabels: {
      control: 'object',
      description: 'Accessible names of levels 0–5, passed through `localize`',
    },
    noDataLabel: textArgType('Accessible name of a cell without data, passed through `localize`'),
    markerLabel: textArgType('Added to the accessible name of a marked cell, passed through `localize`'),
    emptyLabel: textArgType('Screen reader description of a strip without cells, passed through `localize`'),
  },
  args: {
    cells: DATA_CELLS,
    axisLabels: MAIN_AXIS_LABELS,
    loading: false,
    ariaLabel: 'Load by hour',
    levelLabels: LEVEL_LABELS,
    noDataLabel: NO_DATA_LABEL,
    markerLabel: MARKER_LABEL,
    emptyLabel: NO_DATA_LABEL,
  },
  render: (args) => ({
    props: {...args, loadByHour: args.cells},
    template: [
      `<ndwu-heat-strip [cells]="loadByHour" ${argsToTemplate(args, {exclude: ['cells']})}>`,
      TOOLTIP_TEMPLATE,
      '</ndwu-heat-strip>',
    ].join('\n'),
  }),
};

export default meta;

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: [
          'Hover a cell, or Tab into the strip and use the arrow keys, to see the tooltip of that cell.',
          '`loadByHour` stands for your `cells` array; its shape is in the Controls panel.',
        ].join(' '),
      },
    },
  },
};

export const NarrowContainer: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: 'The strip fills its parent, here a 200 px box; the cells shrink and the labels stay at both ends.',
      },
    },
  },
  decorators: [withNarrowLayout],
  render: () => ({
    template: heatStrip([
      `[cells]="${arrayLiteral(NARROW_CELLS)}"`,
      `[axisLabels]="${literal(NARROW_AXIS_LABELS)}"`,
    ]),
  }),
};

export const NoData: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: 'Every cell has `level: null`: the cells use the no-data colour and the `noDataLabel` name.',
      },
    },
  },
  render: () => ({
    template: heatStrip([`[cells]="${arrayLiteral(NO_DATA_CELLS)}"`]),
  }),
};

export const Empty: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: 'No cells: an empty strip that screen readers describe with `emptyLabel`.',
      },
    },
  },
  render: () => ({
    template: heatStrip(['[cells]="[]"']),
  }),
};

export const Loading: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'First strip: loading with data dims the cells and takes them out of the tab order.',
          'Second strip: loading with no cells.',
        ].join(' '),
      },
    },
  },
  decorators: [withStackLayout],
  render: () => ({
    template: lines([
      heatStrip([`[cells]="${arrayLiteral(LEVEL_CELLS)}"`, '[loading]="true"']),
      heatStrip(['[cells]="[]"', '[loading]="true"']),
    ]),
  }),
};

export const Markers: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'Cells 3 and 7 have `marker: true`.',
          'First strip: the default outline.',
          'Second strip: a projected `ndwuHeatStripMarker` template instead.',
          'The cell name gets `markerLabel` either way, so the glyph is `aria-hidden`.',
        ].join(' '),
      },
    },
  },
  decorators: [withStackLayout],
  render: () => ({
    template: lines([
      heatStrip([`[cells]="${arrayLiteral(MARKER_CELLS)}"`]),
      heatStrip([`[cells]="${arrayLiteral(MARKER_CELLS)}"`], MARKER_TEMPLATE),
    ]),
  }),
};

export const CustomCellLabel: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'The string that `cellLabel` returns becomes the `aria-label` of each cell instead of the level and marker labels, so the strip looks the same as Default.',
          'Here `intervalLabel`, a `(cell, index) => string` function in your component, returns the position and the level, such as `Interval 3, level 3`,',
          'or `Interval 3, no data` for a cell without data.',
          'See the names in the browser accessibility inspector (DevTools, Accessibility) or with a screen reader.',
        ].join(' '),
      },
    },
  },
  render: () => ({
    props: {intervalLabel},
    template: heatStrip([`[cells]="${arrayLiteral(LEVEL_CELLS)}"`, '[cellLabel]="intervalLabel"']),
  }),
};

export const OpenedForAccessibility: Story = {
  tags: ['!autodocs'],
  parameters: FIXED_STORY_PARAMETERS,
  play: async () => {
    await userEvent.tab();
    await expect(await screen.findByRole('tooltip')).toBeVisible();
  },
};
