import {
  NdwuCellDefDirective,
  NdwuCellDirective,
  NdwuColumnDefDirective,
  NdwuHeaderCellDefDirective,
  NdwuHeaderCellDirective,
  NdwuHeaderRowComponent,
  NdwuHeaderRowDefDirective,
  NdwuRowComponent,
  NdwuRowDefDirective,
  NdwuTableComponent,
  NdwuTableTranslationTexts,
} from '@ndw-ui-kit/core/table';
import {literal} from './story-literal';
import {lines} from './story-template';

/**
 * Shared fixture for the `Table/*` stories and the `sb-device-table` demo:
 * - `Device`, `DEVICES`, `COLUMNS`: the sample rows and the columns they show;
 * - `columnDef`, `headerRow`, `bodyRow`, `COLUMNS_LITERAL`: builders of the table markup for story templates;
 * - `TABLE_IMPORTS`, `TABLE_A11Y`: the table directives every story imports and the axe switch for its structure;
 * - `*_TEXTS`: the kit `table.*` translation keys for the paginator, skeleton, column pin and resize, and row drag;
 * - `literalBinding`, `toggleId`, `VISUALLY_HIDDEN_STYLES`: small helpers for "Show code", selection and hidden text.
 */

export interface Device {
  id: number;
  name: string;
  band: string;
  ip: string;
  status: 'online' | 'offline';
}

export type Column = Exclude<keyof Device, 'id'>;

export interface ColumnDefOptions {
  headerAttributes?: string;
  footer?: string;
}

export const DEVICES: readonly Device[] = [
  {id: 1, name: 'Living-Room-AP', band: '5 GHz', ip: '192.168.1.2', status: 'online'},
  {id: 2, name: 'Office-Main', band: '2.4 GHz', ip: '192.168.1.10', status: 'online'},
  {id: 3, name: 'Guest-Network', band: '2.4 GHz', ip: '192.168.1.15', status: 'offline'},
  {id: 4, name: 'Lab-5G', band: '5 GHz', ip: '192.168.1.20', status: 'online'},
  {id: 5, name: 'Garage-AP', band: '2.4 GHz', ip: '192.168.1.33', status: 'offline'},
  {id: 6, name: 'Backyard-Mesh', band: '5 GHz', ip: '192.168.1.50', status: 'online'},
  {id: 7, name: 'Basement-Node', band: '2.4 GHz', ip: '192.168.1.60', status: 'offline'},
  {id: 8, name: 'Attic-Repeater', band: '5 GHz', ip: '192.168.1.70', status: 'online'},
  {id: 9, name: 'Kitchen-Speaker', band: '2.4 GHz', ip: '192.168.1.80', status: 'online'},
  {id: 10, name: 'Hallway-Camera', band: '2.4 GHz', ip: '192.168.1.90', status: 'offline'},
  {id: 11, name: 'Bedroom-TV', band: '5 GHz', ip: '192.168.1.100', status: 'online'},
  {id: 12, name: 'Study-Printer', band: '2.4 GHz', ip: '192.168.1.110', status: 'online'},
];

export const COLUMNS: readonly Column[] = ['name', 'band', 'ip', 'status'];

const HEADERS: Readonly<Record<Column, string>> = {
  name: 'Name',
  band: 'Band',
  ip: 'IP address',
  status: 'Status',
};

const columnsLiteral = (columns: readonly string[]): string => {
  return `[${columns.map((column) => `'${column}'`).join(', ')}]`;
};

export const COLUMNS_LITERAL = columnsLiteral(COLUMNS);

export const columnDef = (column: Column, {headerAttributes = '', footer}: ColumnDefOptions = {}): string => {
  const footerCell = footer === undefined ? [] : [`    <td ndwuFooterCell *ndwuFooterCellDef>${footer}</td>`];

  return lines([
    `  <ng-container ndwuColumnDef="${column}">`,
    `    <th ndwuHeaderCell *ndwuHeaderCellDef${headerAttributes}>${HEADERS[column]}</th>`,
    `    <td ndwuCell *ndwuCellDef="let device">{{ device.${column} }}</td>`,
    ...footerCell,
    '  </ng-container>',
  ]);
};

export const headerRow = (columns: string): string => {
  return `  <ndwu-header-row *ndwuHeaderRowDef="${columns}" />`;
};

export const bodyRow = (columns: string, attributes = ''): string => {
  return `  <ndwu-row *ndwuRowDef="let device; columns: ${columns}"${attributes} />`;
};

export const VISUALLY_HIDDEN_STYLES = [
  '.sb-table-visually-hidden {',
  'position: absolute; overflow: hidden; clip-path: inset(50%); width: 1px; height: 1px;',
  'padding: 0; border: 0; white-space: nowrap;',
  '}',
].join(' ');

export const literalBinding = (name: string, value: unknown): string => {
  return value === undefined || value === null ? '' : ` [${name}]="${literal(value)}"`;
};

export const toggleId = (ids: ReadonlySet<number>, id: number): ReadonlySet<number> => {
  const next = new Set(ids);

  if (!next.delete(id)) {
    next.add(id);
  }

  return next;
};

export const TABLE_IMPORTS = [
  NdwuTableComponent,
  NdwuColumnDefDirective,
  NdwuHeaderCellDefDirective,
  NdwuCellDefDirective,
  NdwuHeaderCellDirective,
  NdwuCellDirective,
  NdwuHeaderRowDefDirective,
  NdwuRowDefDirective,
  NdwuHeaderRowComponent,
  NdwuRowComponent,
];

export const TABLE_A11Y = {
  config: {
    rules: [
      // a11y-debt: aria-required-children off: the role="table" host wraps a native table
      {id: 'aria-required-children', enabled: false},
    ],
  },
};

export const PAGINATOR_TEXTS: NdwuTableTranslationTexts['paginator'] = {
  itemsPerPage: 'table.paginator.itemsPerPage',
  range: 'table.paginator.range',
  rangeEmpty: 'table.paginator.rangeEmpty',
  firstPage: 'table.paginator.firstPage',
  previousPage: 'table.paginator.previousPage',
  nextPage: 'table.paginator.nextPage',
  lastPage: 'table.paginator.lastPage',
};

const SKELETON_TEXTS: NdwuTableTranslationTexts['skeleton'] = {loading: 'table.skeleton.loading'};

export const COLUMN_PIN_TEXTS: NdwuTableTranslationTexts['columnPin'] = {
  pin: 'table.columnPin.pin',
  unpin: 'table.columnPin.unpin',
};

export const COLUMN_RESIZE_TEXTS: NdwuTableTranslationTexts['columnResize'] = {resize: 'table.columnResize.resize'};

export const ROW_DRAG_TEXTS: NdwuTableTranslationTexts['rowDragHandle'] = {
  reorder: 'table.rowDragHandle.reorder',
  instructions: 'table.rowDragHandle.instructions',
  grabbed: 'table.rowDragHandle.grabbed',
  moved: 'table.rowDragHandle.moved',
  dropped: 'table.rowDragHandle.dropped',
  cancelled: 'table.rowDragHandle.cancelled',
};

export const TABLE_TEXTS: NdwuTableTranslationTexts = {
  paginator: PAGINATOR_TEXTS,
  skeleton: SKELETON_TEXTS,
  columnPin: COLUMN_PIN_TEXTS,
  columnResize: COLUMN_RESIZE_TEXTS,
  rowDragHandle: ROW_DRAG_TEXTS,
};
