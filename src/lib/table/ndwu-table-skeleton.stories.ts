import {NdwuTableSkeletonComponent, NdwuTableTranslationTexts} from '@ndw-ui-kit/core/table';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';

type SkeletonTexts = NdwuTableTranslationTexts['skeleton'];

type Story = StoryObj<NdwuTableSkeletonComponent>;

const DEFAULT_TEXTS: SkeletonTexts = {loading: 'Loading table data'};
const DEFAULT_COLUMN_WIDTHS = ['200px', '100px', '140px', '100px'];

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {title: 'table', keys: ['table-border-color', 'table-header-bg']},
];

const stringLiteral = (value: string): string => {
  const escaped = value
    .replaceAll('\\', '\\\\')
    .replaceAll('\'', '\\\'')
    .replaceAll('"', '&quot;');

  return `'${escaped}'`;
};

const rawBinding = (name: string): RegExp => new RegExp(`\\s\\[${name}\\]="(?:${name}|this\\['${name}'\\])"`);

const skeletonSourceTransform: typeof argsSourceTransform = (code, context) => {
  const widthsArg = context.args['columnWidths'];
  const widths: readonly unknown[] = Array.isArray(widthsArg) ? widthsArg : [];
  const texts = context.args['skeletonTexts'] as SkeletonTexts;
  let widthsBinding = '';
  let textsBinding = '';

  if (widths.length > 0) {
    widthsBinding = ` [columnWidths]="[${widths.map((width) => stringLiteral(String(width))).join(', ')}]"`;
  }

  if (texts && JSON.stringify(texts) !== JSON.stringify(DEFAULT_TEXTS)) {
    const entries = Object.entries(texts).map(([key, value]) => `${key}: ${stringLiteral(String(value))}`);

    textsBinding = ` [skeletonTexts]="{${entries.join(', ')}}"`;
  }

  const withValues = code
    .replace(rawBinding('columnWidths'), () => widthsBinding)
    .replace(rawBinding('skeletonTexts'), () => textsBinding);

  return argsSourceTransform(withValues, context);
};

const meta: Meta<NdwuTableSkeletonComponent> = {
  title: 'Table/Skeleton',
  component: NdwuTableSkeletonComponent,
  tags: ['autodocs'],
  parameters: {
    cssTokens: CSS_TOKEN_GROUPS,
    a11y: {config: {rules: [{id: 'aria-prohibited-attr', enabled: false}]}},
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
