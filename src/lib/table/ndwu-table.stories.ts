import {NdwuEmptyStateComponent} from '@ndw-ui-kit/core/widgets';
import {
  NdwuCellDefDirective,
  NdwuCellDirective,
  NdwuColumnDefDirective,
  NdwuFooterCellDefDirective,
  NdwuFooterCellDirective,
  NdwuFooterRowComponent,
  NdwuFooterRowDefDirective,
  NdwuHeaderCellDefDirective,
  NdwuHeaderCellDirective,
  NdwuHeaderRowComponent,
  NdwuHeaderRowDefDirective,
  NdwuNoDataRowDirective,
  NdwuRowComponent,
  NdwuRowDefDirective,
  NdwuTableComponent,
} from '@ndw-ui-kit/core/table';
import {Meta, StoryObj, moduleMetadata} from '@storybook/angular';
import {CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {lines} from '@sb/helpers/story-template';

interface Device {
  name: string;
  band: string;
  ip: string;
  status: 'online' | 'offline';
}

type Column = keyof Device;

type Story = StoryObj<NdwuTableComponent<Device>>;

const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

const DEVICES: readonly Device[] = [
  {name: 'Living-Room-AP', band: '5 GHz', ip: '192.168.1.2', status: 'online'},
  {name: 'Office-Main', band: '2.4 GHz', ip: '192.168.1.10', status: 'online'},
  {name: 'Guest-Network', band: '2.4 GHz', ip: '192.168.1.15', status: 'offline'},
  {name: 'Lab-5G', band: '5 GHz', ip: '192.168.1.20', status: 'online'},
  {name: 'Garage-AP', band: '2.4 GHz', ip: '192.168.1.33', status: 'offline'},
  {name: 'Backyard-Mesh', band: '5 GHz', ip: '192.168.1.50', status: 'online'},
  {name: 'Basement-Node', band: '2.4 GHz', ip: '192.168.1.60', status: 'offline'},
  {name: 'Attic-Repeater', band: '5 GHz', ip: '192.168.1.70', status: 'online'},
  {name: 'Kitchen-Speaker', band: '2.4 GHz', ip: '192.168.1.80', status: 'online'},
  {name: 'Hallway-Camera', band: '2.4 GHz', ip: '192.168.1.90', status: 'offline'},
  {name: 'Bedroom-TV', band: '5 GHz', ip: '192.168.1.100', status: 'online'},
  {name: 'Study-Printer', band: '2.4 GHz', ip: '192.168.1.110', status: 'online'},
];

const ONLINE_COUNT = DEVICES.filter(({status}) => status === 'online').length;

const COLUMNS: readonly Column[] = ['name', 'band', 'ip', 'status'];
const COLUMNS_LITERAL = `[${COLUMNS.map((column) => `'${column}'`).join(', ')}]`;

const HEADERS: Readonly<Record<Column, string>> = {
  name: 'Name',
  band: 'Band',
  ip: 'IP address',
  status: 'Status',
};

const FOOTERS: Readonly<Record<Column, string>> = {
  name: `${DEVICES.length} devices`,
  band: '',
  ip: '',
  status: `${ONLINE_COUNT} online`,
};

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {
    title: 'table',
    keys: [
      'table-border-color',
      'table-header-bg',
      'table-header-color',
      'table-cell-bg',
      'table-cell-color',
      'table-row-hover-bg',
      'table-row-selected-bg',
      'table-row-selected-hover-bg',
    ],
  },
];

const columnDef = (column: Column, withFooter: boolean): string => {
  const footerCell = withFooter ? [`    <td ndwuFooterCell *ndwuFooterCellDef>${FOOTERS[column]}</td>`] : [];

  return lines([
    `  <ng-container ndwuColumnDef="${column}">`,
    `    <th ndwuHeaderCell *ndwuHeaderCellDef>${HEADERS[column]}</th>`,
    `    <td ndwuCell *ndwuCellDef="let device">{{ device.${column} }}</td>`,
    ...footerCell,
    '  </ng-container>',
  ]);
};

const columnDefs = (withFooter: boolean): string => {
  return lines(COLUMNS.map((column) => columnDef(column, withFooter)));
};

const BODY_ROW = `  <ndwu-row *ndwuRowDef="let device; columns: ${COLUMNS_LITERAL}" />`;

const BASIC_TABLE = lines([
  '<ndwu-table [dataSource]="devices">',
  columnDefs(false),
  `  <ndwu-header-row *ndwuHeaderRowDef="${COLUMNS_LITERAL}" />`,
  BODY_ROW,
  '</ndwu-table>',
]);

const EMPTY_TABLE = lines([
  '<ndwu-table [dataSource]="[]">',
  columnDefs(false),
  `  <ndwu-header-row *ndwuHeaderRowDef="${COLUMNS_LITERAL}" />`,
  BODY_ROW,
  '  <ng-template ndwuNoDataRow>',
  '    <tr>',
  `      <td colspan="${COLUMNS.length}">`,
  '        <ndwu-empty-state',
  '          size="L"',
  '          pictogram="pictogram_empty"',
  '          header="No devices yet"',
  '          description="Connected devices appear here"',
  '        />',
  '      </td>',
  '    </tr>',
  '  </ng-template>',
  '</ndwu-table>',
]);

const STICKY_TABLE = lines([
  '<ndwu-table tabindex="0" [dataSource]="devices">',
  columnDefs(true),
  `  <ndwu-header-row *ndwuHeaderRowDef="${COLUMNS_LITERAL}; sticky: true" />`,
  BODY_ROW,
  `  <ndwu-footer-row *ndwuFooterRowDef="${COLUMNS_LITERAL}" />`,
  '</ndwu-table>',
]);

const meta: Meta<NdwuTableComponent<Device>> = {
  title: 'Table/Table',
  component: NdwuTableComponent,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        NdwuColumnDefDirective,
        NdwuHeaderCellDefDirective,
        NdwuCellDefDirective,
        NdwuFooterCellDefDirective,
        NdwuHeaderCellDirective,
        NdwuCellDirective,
        NdwuFooterCellDirective,
        NdwuHeaderRowDefDirective,
        NdwuRowDefDirective,
        NdwuFooterRowDefDirective,
        NdwuHeaderRowComponent,
        NdwuRowComponent,
        NdwuFooterRowComponent,
        NdwuNoDataRowDirective,
        NdwuEmptyStateComponent,
      ],
    }),
  ],
  parameters: {
    cssTokens: CSS_TOKEN_GROUPS,
    a11y: {
      config: {
        rules: [
          // NDWU-176: aria-required-children off, no ticket yet: the role="table" host wraps a native table
          {id: 'aria-required-children', enabled: false},
        ],
      },
    },
    docs: {
      description: {
        component: [
          'Data table on top of the CDK table. Each column is an `ndwuColumnDef` with a `*ndwuHeaderCellDef` header cell',
          'and a `*ndwuCellDef` body cell; `*ndwuHeaderRowDef` and `*ndwuRowDef` list the columns to render, in order.',
          'Rows come from `dataSource`: an array, an Observable or a CDK `DataSource`.',
          'The other inputs (`trackBy`, `fixedLayout`, `multiTemplateDataRows`) come from CDK `CdkTable`.',
          'See `Table/Toolbar` and `Table/Skeleton` for the bar above the table and the loading placeholder.',
        ].join(' '),
      },
    },
  },
  argTypes: {
    dataSource: {
      control: 'object',
      description: 'Rows of the table; the story binds them as `devices`, an array of `{name, band, ip, status}` objects',
    },
  },
  args: {
    dataSource: DEVICES.slice(0, 5),
  },
  render: ({dataSource}) => ({
    props: {devices: dataSource},
    template: BASIC_TABLE,
  }),
};

export default meta;

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: [
          'Each cell reads its row through `let device`.',
          'The header and body cells take the `ndwuHeaderCell` / `ndwuCell` attribute, which adds the kit styles.',
        ].join(' '),
      },
    },
  },
};

export const EmptyState: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          '`<ng-template ndwuNoDataRow>` renders when `dataSource` has no rows.',
          'Give it a `<tr>` root with one `<td>` whose `colspan` is the column count: CDK puts `role="row"` on the root.',
        ].join(' '),
      },
    },
  },
  render: () => ({
    template: EMPTY_TABLE,
  }),
};

export const StickyHeaderWithFooter: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          '`sticky: true` on `*ndwuHeaderRowDef` (the `ndwuHeaderRowDefSticky` input) keeps the header row on top while',
          'the rows scroll. `ndwu-table` is the scroll container: give it a `max-height`',
          '(the story sets 336 px in its own styles, which Show code leaves out),',
          'and `tabindex="0"` when no cell holds a focusable element, so keyboard users can scroll it.',
          'The footer row comes from `*ndwuFooterRowDef` and needs an `ndwuFooterCell` with `*ndwuFooterCellDef`',
          'in every column it lists, empty where there is nothing to show; it follows the last row.',
        ].join(' '),
      },
    },
  },
  render: () => ({
    props: {devices: DEVICES},
    template: STICKY_TABLE,
    styles: ['ndwu-table { max-height: 336px; }'],
  }),
};
