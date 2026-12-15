import {NdwuColumnResizeDirective} from '@ndw-ui-kit/core/table';
import {Meta, StoryObj, moduleMetadata} from '@storybook/angular';
import {CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {outputArgType} from '@sb/helpers/arg-types';
import {
  COLUMNS,
  COLUMNS_LITERAL,
  COLUMN_RESIZE_TEXTS,
  DEVICES,
  TABLE_A11Y,
  TABLE_IMPORTS,
  bodyRow,
  columnDef,
  headerRow,
  literalBinding,
} from '@sb/helpers/story-table';
import {lines} from '@sb/helpers/story-template';

type Story = StoryObj<NdwuColumnResizeDirective>;

const RESIZE_BINDINGS = ' ndwuColumnResize [resizeTexts]="resizeTexts" (ndwuColumnResized)="ndwuColumnResized($event)"';

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {title: 'table', keys: ['table-header-color']},
];

const RESIZE_TABLE = lines([
  '<ndwu-table [dataSource]="devices">',
  ...COLUMNS.map((column) => columnDef(column, {headerAttributes: RESIZE_BINDINGS})),
  headerRow(COLUMNS_LITERAL),
  bodyRow(COLUMNS_LITERAL, ''),
  '</ndwu-table>',
]);

const resizeSourceTransform: typeof argsSourceTransform = (code, context) => {
  const withValues = code.replaceAll(
    ' [resizeTexts]="resizeTexts"',
    literalBinding('resizeTexts', context.args['resizeTexts']),
  );

  return argsSourceTransform(withValues, context);
};

const meta: Meta<NdwuColumnResizeDirective> = {
  title: 'Table/Column Resize',
  component: NdwuColumnResizeDirective,
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [...TABLE_IMPORTS, NdwuColumnResizeDirective]})],
  parameters: {
    cssTokens: CSS_TOKEN_GROUPS,
    a11y: TABLE_A11Y,
    docs: {
      description: {
        component: [
          '`ndwuColumnResize` on a header cell adds a handle on its right edge.',
          'Drag it, or focus it and press the Left / Right arrows (with Shift for bigger steps), Home or End.',
          'The directive sets the column width itself and reports it through `ndwuColumnResized`.',
        ].join(' '),
      },
      source: {
        transform: resizeSourceTransform,
      },
    },
  },
  argTypes: {
    resizeTexts: {
      control: 'object',
      description: [
        '`resize`: accessible name of the handle, literal text or a translation key.',
        'The story passes the kit `table.columnResize.resize` key; missing fields fall back to English',
      ].join(' '),
    },
    ndwuColumnResized: outputArgType('ndwuColumnResized', 'Emits the new column width in px'),
  },
  args: {
    resizeTexts: COLUMN_RESIZE_TEXTS,
  },
  render: (args) => ({
    props: {...args, devices: DEVICES.slice(0, 5)},
    template: RESIZE_TABLE,
  }),
};

export default meta;

export const Default: Story = {};
