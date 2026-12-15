import {NdwuEmptyStateComponent} from '@ndw-ui-kit/core/widgets';
import {
  NdwuFooterCellDefDirective,
  NdwuFooterCellDirective,
  NdwuFooterRowComponent,
  NdwuFooterRowDefDirective,
  NdwuNoDataRowDirective,
  NdwuTableComponent,
} from '@ndw-ui-kit/core/table';
import {Meta, StoryObj, moduleMetadata} from '@storybook/angular';
import {CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {
  COLUMNS,
  COLUMNS_LITERAL,
  Column,
  DEVICES,
  Device,
  TABLE_A11Y,
  TABLE_IMPORTS,
  bodyRow,
  columnDef,
  headerRow,
} from '@sb/helpers/story-table';
import {lines} from '@sb/helpers/story-template';

type Story = StoryObj<NdwuTableComponent<Device>>;

const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

const ONLINE_COUNT = DEVICES.filter(({status}) => status === 'online').length;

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

const columnDefs = (withFooter: boolean): string => {
  return lines(COLUMNS.map((column) => columnDef(column, withFooter ? {footer: FOOTERS[column]} : {})));
};

const BODY_ROW = bodyRow(COLUMNS_LITERAL, '');

const BASIC_TABLE = lines([
  '<ndwu-table [dataSource]="devices">',
  columnDefs(false),
  headerRow(COLUMNS_LITERAL),
  BODY_ROW,
  '</ndwu-table>',
]);

const EMPTY_TABLE = lines([
  '<ndwu-table [dataSource]="[]">',
  columnDefs(false),
  headerRow(COLUMNS_LITERAL),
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
  headerRow(`${COLUMNS_LITERAL}; sticky: true`),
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
        ...TABLE_IMPORTS,
        NdwuFooterCellDefDirective,
        NdwuFooterCellDirective,
        NdwuFooterRowDefDirective,
        NdwuFooterRowComponent,
        NdwuNoDataRowDirective,
        NdwuEmptyStateComponent,
      ],
    }),
  ],
  parameters: {
    cssTokens: CSS_TOKEN_GROUPS,
    a11y: TABLE_A11Y,
    docs: {
      description: {
        component: [
          'Data table on top of the CDK table. Each column is an `ndwuColumnDef` with a `*ndwuHeaderCellDef` header cell',
          'and a `*ndwuCellDef` body cell; `*ndwuHeaderRowDef` and `*ndwuRowDef` list the columns to render, in order.',
          'Rows come from `dataSource`: an array, an Observable or a CDK `DataSource`.',
          'The other inputs (`trackBy`, `fixedLayout`, `multiTemplateDataRows`) come from CDK `CdkTable`.',
          'See `Table/Toolbar` and `Table/Skeleton` for the bar above the table and the loading placeholder.',
          'See `Table/Sort`, `Table/Paginator`, `Table/Column Resize`, `Table/Column Pin` and `Table/Row Drag`',
          'for the interactive pieces, and `DeviceTable` below for all of them together.',
        ].join(' '),
      },
    },
  },
  argTypes: {
    dataSource: {
      control: 'object',
      description: 'Rows of the table; the story binds them as `devices`, an array of `{id, name, band, ip, status}` objects',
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
