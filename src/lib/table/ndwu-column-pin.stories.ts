import {signal} from '@angular/core';
import {NDWU_SIZE, NdwuSize} from '@ndw-ui-kit/core';
import {NdwuColumnPinComponent} from '@ndw-ui-kit/core/table';
import {Meta, StoryObj, moduleMetadata} from '@storybook/angular';
import {CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {outputArgType, sizeArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {withControlledArgs} from '@sb/helpers/story-controlled';
import {
  COLUMNS,
  COLUMNS_LITERAL,
  COLUMN_PIN_TEXTS,
  DEVICES,
  TABLE_A11Y,
  TABLE_IMPORTS,
  bodyRow,
  columnDef,
  headerRow,
  literalBinding,
} from '@sb/helpers/story-table';
import {lines} from '@sb/helpers/story-template';

type PinArgs = NdwuColumnPinComponent & SizeArg;

type Story = StoryObj<PinArgs>;

const SIZES = Object.values(NDWU_SIZE);
const PIN_EVENT = ' (pinnedChange)="onPinnedChange($event)"';

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {title: 'table', keys: ['table-header-color']},
];

const PIN_STYLES = ['ndwu-table { max-width: 560px; }', 'th { width: 200px; }'];

const pinTable = (size: NdwuSize | undefined): string => {
  const sizeAttribute = size ? ` size="${size}"` : '';

  return lines([
    '<ndwu-table [dataSource]="devices">',
    '  <ng-container ndwuColumnDef="name" [sticky]="isPinned()">',
    '    <th ndwuHeaderCell *ndwuHeaderCellDef>',
    '      Name',
    `      <button ndwuColumnPin${sizeAttribute} [pinned]="isPinned()" [pinTexts]="pinTexts"${PIN_EVENT}></button>`,
    '    </th>',
    '    <td ndwuCell *ndwuCellDef="let device">{{ device.name }}</td>',
    '  </ng-container>',
    ...COLUMNS.filter((column) => column !== 'name').map((column) => columnDef(column, {})),
    headerRow(COLUMNS_LITERAL),
    bodyRow(COLUMNS_LITERAL, ''),
    '</ndwu-table>',
  ]);
};

const pinSourceTransform: typeof argsSourceTransform = (code, context) => {
  return code
    .replaceAll('isPinned()', String(context.args['pinned']))
    .replace(' [pinTexts]="pinTexts"', literalBinding('pinTexts', context.args['pinTexts']))
    .replace(PIN_EVENT, '');
};

const meta: Meta<PinArgs> = {
  title: 'Table/Column Pin',
  component: NdwuColumnPinComponent,
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [...TABLE_IMPORTS, NdwuColumnPinComponent]})],
  parameters: {
    sizes: SIZES,
    cssTokens: CSS_TOKEN_GROUPS,
    a11y: TABLE_A11Y,
    docs: {
      description: {
        component: [
          '`button[ndwuColumnPin]` in a header cell toggles the pin icon and reports the wish through `pinnedChange`.',
          'It does not pin anything: the app keeps the state and binds it to the column definition\'s `sticky`,',
          '`<ng-container ndwuColumnDef="name" [sticky]="namePinned()">`. A pinned column stays at the left edge',
          'while the table scrolls sideways.',
        ].join(' '),
      },
      source: {
        transform: pinSourceTransform,
      },
    },
  },
  argTypes: {
    pinned: {
      control: 'boolean',
      description: 'Pin state shown by the button; bind the same value to the column\'s `sticky`',
    },
    pinTexts: {
      control: 'object',
      description: [
        '`pin` / `unpin`: accessible names for both states, literal text or translation keys.',
        'The story passes the kit `table.columnPin.*` keys; missing fields fall back to English',
      ].join(' '),
    },
    size: sizeArgType(SIZES),
    pinnedChange: outputArgType('pinnedChange', 'Emits the requested pin state after a click'),
  },
  args: {
    pinned: false,
    pinTexts: COLUMN_PIN_TEXTS,
  },
  render: (args) => {
    const isPinned = signal(args.pinned);

    return {
      props: {
        ...args,
        devices: DEVICES.slice(0, 5),
        isPinned,
        onPinnedChange: (pinned: boolean) => {
          isPinned.set(pinned);
          args.pinnedChange(pinned);
        },
      },
      template: pinTable(args.size),
      styles: PIN_STYLES,
    };
  },
};

export default meta;

export const Default: Story = {
  decorators: [withControlledArgs('pinnedChange', (pinned) => ({pinned}))],
  parameters: {
    docs: {
      description: {
        story: [
          'Pin Name, then scroll the table sideways: the column stays.',
          'The story gives every header 200 px in a 560 px box so the table scrolls; Show code leaves these styles out.',
          'Changing a control resets the story to the `pinned` arg.',
        ].join(' '),
      },
    },
  },
};
