import {computed, signal} from '@angular/core';
import {NdwuSortDirective, NdwuSortHeaderComponent, NdwuSortState} from '@ndw-ui-kit/core/table';
import {Meta, StoryObj, moduleMetadata} from '@storybook/angular';
import {CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {outputArgType} from '@sb/helpers/arg-types';
import {withControlledArgs} from '@sb/helpers/story-controlled';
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
  literalBinding,
} from '@sb/helpers/story-table';
import {lines} from '@sb/helpers/story-template';

type SortArgs = NdwuSortDirective & {
  ndwuSort: NdwuSortState;
  ndwuSortChange: (state: NdwuSortState) => void;
};

type Story = StoryObj<SortArgs>;

const SORTABLE: readonly Column[] = ['name', 'band', 'status'];
const ROWS = DEVICES.slice(0, 5);
const SORT_BINDINGS = ' [ndwuSort]="sortState()" (ndwuSortChange)="onSortChange($event)"';

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {title: 'table', keys: ['table-header-color', 'table-cell-color']},
];

const collator = new Intl.Collator(undefined, {numeric: true});

const sortRows = (rows: readonly Device[], {active, direction}: NdwuSortState): readonly Device[] => {
  if (active === '' || direction === '') {
    return rows;
  }

  const column = active as Column;
  const factor = direction === 'asc' ? 1 : -1;

  return [...rows].sort((left, right) => factor * collator.compare(left[column], right[column]));
};

const SORT_TABLE = lines([
  `<ndwu-table [dataSource]="rows()"${SORT_BINDINGS}>`,
  ...COLUMNS.map((column) => columnDef(column, {
    headerAttributes: SORTABLE.includes(column) ? ` ndwuSortHeader="${column}"` : '',
  })),
  headerRow(COLUMNS_LITERAL),
  bodyRow(COLUMNS_LITERAL),
  '</ndwu-table>',
]);

const sortSourceTransform: typeof argsSourceTransform = (code, context) => {
  return argsSourceTransform(code, context)
    .replace('[dataSource]="rows()"', '[dataSource]="devices"')
    .replace(SORT_BINDINGS, literalBinding('ndwuSort', context.args['ndwuSort']));
};

const meta: Meta<SortArgs> = {
  title: 'Table/Sort',
  component: NdwuSortDirective,
  subcomponents: {NdwuSortHeaderComponent},
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [...TABLE_IMPORTS, NdwuSortDirective, NdwuSortHeaderComponent]})],
  parameters: {
    cssTokens: CSS_TOKEN_GROUPS,
    a11y: TABLE_A11Y,
    docs: {
      description: {
        component: [
          'Click-to-sort headers. `ndwuSort` on `ndwu-table` holds the sort state `{active, direction}`;',
          '`ndwuSortHeader="<column id>"` on a header cell makes it a sort button.',
          'A click cycles the column through `asc`, `desc` and no sort. The directive only reports the state:',
          'an app binds it to `NdwuTableDataSource`, `[(ndwuSort)]="dataSource.sort"`, which sorts the rows',
          '(see `Table/Table` `DeviceTable`). Row drag is always off on a table with `ndwuSort`.',
        ].join(' '),
      },
      source: {
        transform: sortSourceTransform,
      },
    },
  },
  argTypes: {
    ndwuSort: {
      control: 'object',
      description: [
        'Sort state: `active` is the column id, `direction` is `asc`, `desc` or empty.',
        'Two-way: `[(ndwuSort)]`. An empty `active` or `direction` means no sort',
      ].join(' '),
      table: {category: 'inputs', type: {summary: 'NdwuSortState'}},
    },
    ndwuSortChange: outputArgType('ndwuSortChange', 'Emits the new sort state after a header click'),
  },
  args: {
    ndwuSort: {active: '', direction: ''},
  },
  render: (args) => {
    const sortState = signal(args.ndwuSort);

    return {
      props: {
        sortState,
        rows: computed(() => sortRows(ROWS, sortState())),
        onSortChange: (state: NdwuSortState) => {
          sortState.set(state);
          args.ndwuSortChange(state);
        },
      },
      template: SORT_TABLE,
    };
  },
};

export default meta;

export const Default: Story = {
  decorators: [withControlledArgs('ndwuSortChange', (ndwuSort) => ({ndwuSort}))],
  parameters: {
    docs: {
      description: {
        story: [
          'Click Name, Band or Status; IP address has no `ndwuSortHeader` and stays plain.',
          'The story sorts the rows itself, the way `NdwuTableDataSource` does;',
          'changing a control resets the story to the `ndwuSort` arg.',
          'Show code has only the bindings: sort the rows yourself, or bind `[(ndwuSort)]="dataSource.sort"`',
          'to an `NdwuTableDataSource`.',
        ].join(' '),
      },
    },
  },
};
