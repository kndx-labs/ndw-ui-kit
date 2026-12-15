import {signal} from '@angular/core';
import {CdkDragDrop, moveItemInArray} from '@angular/cdk/drag-drop';
import {
  NdwuRowDragDirective,
  NdwuRowDragHandleComponent,
  NdwuRowDraggableDirective,
  NdwuTableTranslationTexts,
} from '@ndw-ui-kit/core/table';
import {Meta, StoryObj, moduleMetadata} from '@storybook/angular';
import {expect, waitFor} from 'storybook/test';
import {CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {outputArgType} from '@sb/helpers/arg-types';
import {
  COLUMNS,
  DEVICES,
  Device,
  ROW_DRAG_TEXTS,
  TABLE_A11Y,
  TABLE_IMPORTS,
  VISUALLY_HIDDEN_STYLES,
  bodyRow,
  columnDef,
  columnsLiteral,
  headerRow,
  literalBinding,
  visuallyHidden,
} from '@sb/helpers/story-table';
import {lines} from '@sb/helpers/story-template';

interface RowMove {
  previousIndex: number;
  currentIndex: number;
}

type RowDragArgs = NdwuRowDragDirective & {
  dragTexts: NdwuTableTranslationTexts['rowDragHandle'];
  ndwuRowDrop: (move: RowMove) => void;
};

type Story = StoryObj<RowDragArgs>;

const FIXED_STORY_PARAMETERS = {controls: {disable: true}};
const DRAG_COLUMNS_LITERAL = columnsLiteral(['drag', ...COLUMNS]);
const TABLE_ATTRIBUTES = '[dataSource]="devices()" ndwuRowDrag [ndwuRowDragDisabled]="ndwuRowDragDisabled"';

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {
    title: 'table',
    keys: ['table-header-color', 'table-cell-color', 'table-cell-bg', 'table-row-selected-bg'],
  },
];

const DRAG_STYLES = [VISUALLY_HIDDEN_STYLES, '.sb-table-drag-cell { width: 56px; }'];

const ROW_DRAG_TABLE = lines([
  `<ndwu-table ${TABLE_ATTRIBUTES} (ndwuRowDrop)="onRowDrop($event)">`,
  '  <ng-container ndwuColumnDef="drag">',
  `    <th ndwuHeaderCell *ndwuHeaderCellDef class="sb-table-drag-cell">${visuallyHidden('Reorder')}</th>`,
  '    <td ndwuCell *ndwuCellDef="let device">',
  '      <button ndwuRowDragHandle [dragTexts]="dragTexts" [attr.aria-label]="\'Reorder \' + device.name"></button>',
  '    </td>',
  '  </ng-container>',
  ...COLUMNS.map((column) => columnDef(column)),
  headerRow(DRAG_COLUMNS_LITERAL),
  bodyRow(DRAG_COLUMNS_LITERAL, ' [ndwuRowDraggable]="device"'),
  '</ndwu-table>',
]);

const rowDragSourceTransform: typeof argsSourceTransform = (code, context) => {
  const withValues = code
    .replace('[dataSource]="devices()"', '[dataSource]="devices"')
    .replace(' [dragTexts]="dragTexts"', literalBinding('dragTexts', context.args['dragTexts']));

  return argsSourceTransform(withValues, context);
};

const meta: Meta<RowDragArgs> = {
  title: 'Table/Row Drag',
  component: NdwuRowDragDirective,
  subcomponents: {NdwuRowDragHandleComponent, NdwuRowDraggableDirective},
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [...TABLE_IMPORTS, NdwuRowDragDirective, NdwuRowDraggableDirective, NdwuRowDragHandleComponent],
    }),
  ],
  parameters: {
    cssTokens: CSS_TOKEN_GROUPS,
    a11y: TABLE_A11Y,
    docs: {
      description: {
        component: [
          'Row reordering. `ndwuRowDrag` on `ndwu-table` makes the body a drop list,',
          '`[ndwuRowDraggable]="row"` on each `ndwu-row` passes the row data (`ndwuRowDraggableDisabled` locks one row),',
          'and `button[ndwuRowDragHandle]` in a cell is the grip: drag it, or focus it and press Space or Enter,',
          'the Up / Down arrows, Home / End, Space or Enter to drop and Escape to cancel.',
          'The directive only reports the move through `ndwuRowDrop`; the app reorders its data,',
          'with `NdwuTableDataSource` through `dataSource.moveRow(event.previousIndex, event.currentIndex)`.',
          'Row drag is always off on a table that also has `ndwuSort`.',
        ].join(' '),
      },
      source: {
        transform: rowDragSourceTransform,
      },
    },
  },
  argTypes: {
    ndwuRowDragDisabled: {
      control: 'boolean',
      description: 'Locks every row in place',
    },
    dragTexts: {
      control: 'object',
      description: [
        'Input of `button[ndwuRowDragHandle]`: its default name, the keyboard instructions and the announcements',
        '(`grabbed`, `moved`, `dropped`, `cancelled` interpolate `position` and `count`), literal text or',
        'translation keys. The story passes the kit `table.rowDragHandle.*` keys; missing fields fall back to English.',
        'A per-row `aria-label` on the handle wins over `reorder`',
      ].join(' '),
      table: {category: 'inputs'},
    },
    ndwuRowDrop: outputArgType(
      'ndwuRowDrop',
      'CDK `CdkDragDrop` event after a drop; the story logs only `previousIndex` and `currentIndex`',
    ),
  },
  args: {
    ndwuRowDragDisabled: false,
    dragTexts: ROW_DRAG_TEXTS,
  },
  render: (args) => {
    const devices = signal<readonly Device[]>(DEVICES.slice(0, 5));

    return {
      props: {
        ...args,
        devices,
        onRowDrop: ({previousIndex, currentIndex}: CdkDragDrop<unknown>) => {
          devices.update((rows) => {
            const next = [...rows];

            moveItemInArray(next, previousIndex, currentIndex);

            return next;
          });
          args.ndwuRowDrop({previousIndex, currentIndex});
        },
      },
      template: ROW_DRAG_TABLE,
      styles: DRAG_STYLES,
    };
  },
};

export default meta;

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: [
          'Drag a grip, or Tab to it and use the keyboard. The story reorders its own copy of the rows;',
          'changing a control resets it to the original order.',
          'Show code leaves out the story styles of `sb-table-drag-cell` (a 56 px column) and',
          '`sb-table-visually-hidden` (header text only for screen readers): use your own width and visually hidden class.',
        ].join(' '),
      },
    },
  },
};

export const FocusedHandleForAccessibility: Story = {
  tags: ['!autodocs'],
  parameters: FIXED_STORY_PARAMETERS,
  play: async ({canvas, userEvent}) => {
    await userEvent.tab();

    const handle = canvas.getAllByRole('button', {name: /^Reorder /})[0];

    await expect(handle).toHaveFocus();
    await waitFor(() => expect(handle).toHaveAccessibleDescription());
  },
};
