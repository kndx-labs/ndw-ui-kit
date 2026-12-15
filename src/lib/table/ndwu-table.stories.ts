import {computed, signal} from '@angular/core';
import {NdwuCheckboxComponent, NdwuIconComponent} from '@ndw-ui-kit/core';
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
import {SbDeviceTableComponent} from '@sb/demos/device-table.component';
import deviceTableTemplate from '@sb/demos/device-table.component.html?raw';
import {
  COLUMNS,
  COLUMNS_LITERAL,
  Column,
  DEVICES,
  Device,
  HEADERS,
  TABLE_A11Y,
  TABLE_IMPORTS,
  bodyRow,
  columnDef,
  columnsLiteral,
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

const SELECTION_ROWS = DEVICES.slice(0, 5);
const SELECT_COLUMNS_LITERAL = columnsLiteral(['select', ...COLUMNS]);

const SELECTION_TABLE = lines([
  '<ndwu-table [dataSource]="devices">',
  '  <ng-container ndwuColumnDef="select">',
  '    <th ndwuHeaderCell *ndwuHeaderCellDef>',
  '      <ndwu-checkbox',
  '        aria-label="Select all rows"',
  '        [checked]="allSelected()"',
  '        [indeterminate]="someSelected()"',
  '        (checkedChange)="toggleAll()"',
  '      />',
  '    </th>',
  '    <td ndwuCell *ndwuCellDef="let device">',
  '      <ndwu-checkbox',
  '        [aria-label]="\'Select \' + device.name"',
  '        [checked]="isSelected(device)"',
  '        (checkedChange)="toggleRow(device)"',
  '      />',
  '    </td>',
  '  </ng-container>',
  ...COLUMNS.map((column) => columnDef(column, {})),
  headerRow(SELECT_COLUMNS_LITERAL),
  bodyRow(SELECT_COLUMNS_LITERAL, ' [class.ndwu-row--selected]="isSelected(device)"'),
  '</ndwu-table>',
]);

const DETAIL_TABLE = lines([
  '<ndwu-table [dataSource]="devices" [multiTemplateDataRows]="true">',
  '  <ng-container ndwuColumnDef="name">',
  `    <th ndwuHeaderCell *ndwuHeaderCellDef>${HEADERS.name}</th>`,
  '    <td ndwuCell *ndwuCellDef="let device">',
  '      <button',
  '        type="button"',
  '        class="ndwu-table__expand-icon"',
  '        [attr.aria-expanded]="isExpanded(device)"',
  '        [attr.aria-label]="(isExpanded(device) ? \'Collapse \' : \'Expand \') + device.name"',
  '        (click)="toggleExpand(device)"',
  '      >',
  '        <ndwu-icon [name]="isExpanded(device) ? \'chevron_down_S\' : \'chevron_right_S\'" />',
  '      </button>',
  '      {{ device.name }}',
  '    </td>',
  '  </ng-container>',
  ...COLUMNS.filter((column) => column !== 'name').map((column) => columnDef(column, {})),
  '  <ng-container ndwuColumnDef="detail">',
  `    <td ndwuCell *ndwuCellDef="let device" colspan="${COLUMNS.length}">`,
  '      IP {{ device.ip }} · {{ device.band }} · last seen {{ device.status === \'online\' ? \'now\' : \'2 hours ago\' }}',
  '    </td>',
  '  </ng-container>',
  headerRow(COLUMNS_LITERAL),
  bodyRow(COLUMNS_LITERAL, ''),
  '  <ndwu-row',
  '    *ndwuRowDef="let device; columns: [\'detail\']; when: isDetailRow"',
  '    class="ndwu-row--detail"',
  '    [style.display]="isExpanded(device) ? null : \'none\'"',
  '  />',
  '</ndwu-table>',
]);

const toggleId = (ids: ReadonlySet<number>, id: number): ReadonlySet<number> => {
  const next = new Set(ids);

  if (!next.delete(id)) {
    next.add(id);
  }

  return next;
};

const selectionProps = (rows: readonly Device[]) => {
  const selected = signal<ReadonlySet<number>>(new Set());
  const count = computed(() => selected().size);

  return {
    devices: rows,
    allSelected: computed(() => count() === rows.length),
    someSelected: computed(() => count() > 0 && count() < rows.length),
    isSelected: (device: Device) => selected().has(device.id),
    toggleRow: (device: Device) => {
      selected.update((ids) => toggleId(ids, device.id));
    },
    toggleAll: () => {
      selected.update((ids) => new Set(ids.size === rows.length ? [] : rows.map(({id}) => id)));
    },
  };
};

const detailProps = (rows: readonly Device[]) => {
  const expanded = signal<ReadonlySet<number>>(new Set());

  return {
    devices: rows,
    isDetailRow: () => true,
    isExpanded: (device: Device) => expanded().has(device.id),
    toggleExpand: (device: Device) => {
      expanded.update((ids) => toggleId(ids, device.id));
    },
  };
};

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

export const RowSelection: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'A `select` column with `ndwu-checkbox` in the header and in each row; the app keeps the selected ids.',
          'The header box is checked when every row is selected and indeterminate when some are;',
          '`ndwu-row--selected` on `ndwu-row` paints a selected row.',
          'Name the checkboxes through their `aria-label` input.',
        ].join(' '),
      },
    },
  },
  decorators: [moduleMetadata({imports: [NdwuCheckboxComponent]})],
  render: () => ({
    props: selectionProps(SELECTION_ROWS),
    template: SELECTION_TABLE,
  }),
};

export const DetailRows: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          '`[multiTemplateDataRows]="true"` lets one data row render two row definitions: the normal row and a',
          'detail row (`when: isDetailRow`) with one cell across all columns (`colspan`) and the `ndwu-row--detail` class.',
          'The expand button (`ndwu-table__expand-icon`) sets `aria-expanded`;',
          'the detail row is hidden with `display: none`, because `when` is checked only when the rows change.',
        ].join(' '),
      },
    },
  },
  decorators: [moduleMetadata({imports: [NdwuIconComponent]})],
  render: () => ({
    props: detailProps(SELECTION_ROWS),
    template: DETAIL_TABLE,
  }),
};

export const DeviceTable: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: lines([
          'All features together: toolbar, filter, loading skeleton, row selection, an enabled toggle,',
          'sort, column resize and pin, detail rows, row actions, an empty state and the paginator.',
          '',
          '- **Data source:** `new NdwuTableDataSource<Device>({filterPredicate})` filters, sorts and pages the rows:',
          '`[dataSource]="dataSource"`, `[(ndwuSort)]="dataSource.sort"`, and on the paginator',
          '`[length]="dataSource.length()"`, `[(pageSize)]="dataSource.pageSize"`, `[(pageIndex)]="dataSource.pageIndex"`.',
          '- **Kit texts:** the paginator, skeleton, pin and resize take the kit `table.*` translation keys.',
          '- **Loading:** the skeleton has a known `aria-prohibited-attr` violation, see `Table/Skeleton`.',
          '',
          'The class code is in `.storybook/demos/device-table.component.ts`, the styles in its `.scss`.',
          'Row drag is not here: it is always off on a table with `ndwuSort` (see `Table/Row Drag`).',
        ]),
      },
      source: {
        code: deviceTableTemplate.trimEnd(),
        language: 'html',
      },
    },
  },
  decorators: [moduleMetadata({imports: [SbDeviceTableComponent]})],
  render: () => ({
    template: '<sb-device-table />',
  }),
};
