import {NdwuTableSkeletonComponent, NdwuTableTranslationTexts} from '@ndw-ui-kit/core/table';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {literal} from '@sb/helpers/story-literal';

type SkeletonTexts = NdwuTableTranslationTexts['skeleton'];

type Story = StoryObj<NdwuTableSkeletonComponent>;

const DEFAULT_TEXTS: SkeletonTexts = {loading: 'Loading table data'};
const DEFAULT_COLUMN_WIDTHS = ['200px', '100px', '140px', '100px'];

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {title: 'table', keys: ['table-border-color', 'table-header-bg']},
];

const skeletonSourceTransform: typeof argsSourceTransform = (code, context) => {
  const widths: unknown = context.args['columnWidths'];
  const texts: unknown = context.args['skeletonTexts'];
  const widthsBinding = Array.isArray(widths) && widths.length > 0
    ? ` [columnWidths]="${literal(widths.map((width) => String(width)))}"`
    : '';
  const textsBinding = texts && literal(texts) !== literal(DEFAULT_TEXTS) ? ` [skeletonTexts]="${literal(texts)}"` : '';

  const withValues = code
    .replace(' [columnWidths]="columnWidths"', widthsBinding)
    .replace(' [skeletonTexts]="skeletonTexts"', textsBinding);

  return argsSourceTransform(withValues, context);
};

const meta: Meta<NdwuTableSkeletonComponent> = {
  title: 'Table/Skeleton',
  component: NdwuTableSkeletonComponent,
  tags: ['autodocs'],
  parameters: {
    cssTokens: CSS_TOKEN_GROUPS,
    a11y: {
      config: {
        rules: [
          // NDWU-176: aria-prohibited-attr off, no ticket yet: aria-label sits on a div without a role
          {id: 'aria-prohibited-attr', enabled: false},
        ],
      },
    },
    docs: {
      description: {
        component: [
          'Loading placeholder in the shape of a table: a header and `rows` × `columns` pulsing bars,',
          'marked busy for screen readers. Show it in place of `ndwu-table` while the data loads.',
        ].join(' '),
      },
      source: {
        transform: skeletonSourceTransform,
      },
    },
  },
  argTypes: {
    rows: {
      control: {type: 'number', min: 1},
      description: 'Number of body rows',
    },
    columns: {
      control: {type: 'number', min: 1},
      description: 'Number of columns; when `columnWidths` is set, keep it equal to the number of widths',
    },
    columnWidths: {
      control: 'object',
      description: [
        'CSS widths of the columns, in order; pass the widths of the real table so the layout doesn\'t jump when data',
        'arrives. A width is the column\'s minimum; leftover space is shared in proportion to the numbers.',
        'Without widths all columns are equal. Give a width to every column or to none:',
        'next to columns with a width, a column without one shrinks to its padding',
      ].join(' '),
    },
    skeletonTexts: {
      control: 'object',
      description:
        '`loading`: accessible name of the busy table, literal text or a translation key; missing fields fall back to English',
    },
  },
  args: {
    rows: 5,
    columns: 4,
    columnWidths: DEFAULT_COLUMN_WIDTHS,
    skeletonTexts: DEFAULT_TEXTS,
  },
  render: (args) => ({
    props: args,
    template: `<ndwu-table-skeleton ${argsToTemplate(args)} />`,
  }),
};

export default meta;

export const Default: Story = {};
