import {NDWU_SIZE} from '@ndw-ui-kit/core';
import {NdwuPaginatorComponent} from '@ndw-ui-kit/core/table';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {outputArgType, sizeArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {withControlledArgs} from '@sb/helpers/story-controlled';
import {PAGINATOR_TEXTS, literalBinding} from '@sb/helpers/story-table';

type PaginatorArgs = NdwuPaginatorComponent & SizeArg;

type Story = StoryObj<PaginatorArgs>;

const SIZES = Object.values(NDWU_SIZE);

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {title: 'table', keys: ['table-cell-color', 'table-header-color']},
];

const paginatorSourceTransform: typeof argsSourceTransform = (code, context) => {
  const withValues = code
    .replace(' [pageSizeOptions]="pageSizeOptions"', literalBinding('pageSizeOptions', context.args['pageSizeOptions']))
    .replace(' [paginatorTexts]="paginatorTexts"', literalBinding('paginatorTexts', context.args['paginatorTexts']));

  return argsSourceTransform(withValues, context);
};

const meta: Meta<PaginatorArgs> = {
  title: 'Table/Paginator',
  component: NdwuPaginatorComponent,
  tags: ['autodocs'],
  parameters: {
    sizes: SIZES,
    cssTokens: CSS_TOKEN_GROUPS,
    docs: {
      description: {
        component: [
          'Page navigation under a table: first, previous, next and last buttons, the range text and a page size',
          'select. Bind it to `NdwuTableDataSource`: `[length]="dataSource.length()"`,',
          '`[(pageIndex)]="dataSource.pageIndex"`, `[(pageSize)]="dataSource.pageSize"`',
          '(see `Table/Table` `DeviceTable`).',
        ].join(' '),
      },
      source: {
        transform: paginatorSourceTransform,
      },
    },
  },
  argTypes: {
    length: {
      control: {type: 'number', min: 0},
      description: 'Total row count; with `NdwuTableDataSource` bind `dataSource.length()`, the count after filtering',
    },
    pageSizeOptions: {
      control: 'object',
      description: [
        'Page sizes in the select. With one option the select is hidden.',
        'A `pageSize` that is not in the list leaves the select empty',
      ].join(' '),
    },
    pageIndex: {
      control: {type: 'number', min: 0},
      description: 'Zero-based page index. Two-way: `[(pageIndex)]`',
      table: {category: 'inputs'},
    },
    pageSize: {
      control: {type: 'number', min: 1},
      description: 'Rows per page. Two-way: `[(pageSize)]`',
      table: {category: 'inputs'},
    },
    paginatorTexts: {
      control: 'object',
      description: [
        'Labels: literal text or translation keys; `range` interpolates `start`, `end` and `length`.',
        'The story passes the kit `table.paginator.*` keys, which follow the Locale toolbar.',
        'Missing fields fall back to English',
      ].join(' '),
    },
    size: sizeArgType(SIZES),
    page: outputArgType('page', 'Emits `{pageIndex, pageSize, length}` after a page or page size change'),
    pageIndexChange: outputArgType('pageIndexChange', 'Emits the new page index'),
    pageSizeChange: outputArgType('pageSizeChange', 'Emits the new page size'),
  },
  args: {
    length: 48,
    pageSizeOptions: [5, 10, 25],
    pageIndex: 0,
    pageSize: 10,
    paginatorTexts: PAGINATOR_TEXTS,
  },
  render: (args) => ({
    props: args,
    template: `<ndwu-paginator ${argsToTemplate(args)} />`,
  }),
};

export default meta;

export const Default: Story = {
  decorators: [
    withControlledArgs('pageIndexChange', (pageIndex) => ({pageIndex})),
    withControlledArgs('pageSizeChange', (pageSize) => ({pageSize})),
  ],
  parameters: {
    docs: {
      description: {
        story: 'On this story\'s own page the story writes `pageIndex` and `pageSize` back into the controls.',
      },
    },
  },
};
