import {
  NDWU_SIZE,
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  NdwuMultiSelectComponent,
  type NdwuOption,
  type NdwuOptionGroup,
} from '@ndw-ui-kit/core';
import {Meta, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, outputArgType, sizeArgType, textArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {withControlledArgs} from '@sb/helpers/story-controlled';
import {withStackLayout} from '@sb/helpers/story-layout';
import {arrayLiteral} from '@sb/helpers/story-literal';
import {lines} from '@sb/helpers/story-template';

type MultiSelectStoryArgs = NdwuMultiSelectComponent & SizeArg;

type Story = StoryObj<MultiSelectStoryArgs>;

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL, NDWU_SIZE.XXL];
const OPTIONS: readonly NdwuOption[] = [
  {value: 'de', label: 'Germany', groupId: 'europe'},
  {value: 'fr', label: 'France', groupId: 'europe'},
  {value: 'jp', label: 'Japan', groupId: 'asia'},
];
const GROUPS: readonly NdwuOptionGroup[] = [
  {id: 'europe', label: 'Europe'},
  {id: 'asia', label: 'Asia'},
];
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

const listBinding = (name: string, items: readonly unknown[]): string => {
  return `[${name}]="${arrayLiteral(items)}"`.split('\n').join('\n    ');
};

const OPTIONS_BINDING = listBinding('options', OPTIONS);
const GROUPS_BINDING = listBinding('groups', GROUPS);

const listSource = (code: string, name: string, items: readonly unknown[] | undefined): string => {
  const binding = items === undefined || items.length === 0 ? '' : `\n    ${listBinding(name, items)}`;

  return code.replace(`\n    [${name}]="${name}"`, binding);
};

const multiSelectSourceTransform: typeof argsSourceTransform = (code, context) => {
  const options = context.args['options'] as readonly NdwuOption[] | undefined;
  const groups = context.args['groups'] as readonly NdwuOptionGroup[] | undefined;

  return argsSourceTransform(listSource(listSource(code, 'options', options), 'groups', groups), context);
};

const meta: Meta<MultiSelectStoryArgs> = {
  title: 'Core/Multi Select',
  component: NdwuMultiSelectComponent,
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [NdwuFloatingLabelComponent, NdwuFormFieldComponent]})],
  parameters: {
    sizes: SIZES,
    docs: {
      description: {
        component:
          'Multi-selection control without an Angular forms dependency; controlled through `value` and `valueChange`. Put the control in `ndwu-form-field`; the frame reads readonly state from the control.',
      },
      source: {
        transform: multiSelectSourceTransform,
      },
    },
  },
  argTypes: {
    value: {
      control: 'object',
      description: 'Selected option values; update them from `valueChange`',
    },
    id: textArgType('Id of the focusable trigger'),
    name: textArgType('Hidden input name for native form submission'),
    placeholder: textArgType('Placeholder shown while no options are selected'),
    sheetTitle: textArgType('Title shown in the mobile sheet header'),
    disabled: booleanArgType('Disables the control'),
    readonly: booleanArgType('Blocks opening while keeping the trigger focusable'),
    invalid: booleanArgType('Shows the invalid style'),
    required: booleanArgType('Sets `aria-required` on the trigger'),
    showSelectAll: booleanArgType('Shows select all in the mobile sheet footer'),
    selectAllLabel: textArgType('Label for the mobile select all checkbox'),
    confirmBtnLabel: textArgType('Label for the mobile confirmation button'),
    closeButtonAriaLabel: textArgType('Accessible label for the mobile close button'),
    size: sizeArgType(SIZES),
    valueChange: outputArgType('valueChange', 'Emits the applied array after user selection'),
    blurred: outputArgType('blurred', 'Emits when the trigger blurs or the panel closes'),
  },
  args: {
    value: ['de'],
    options: OPTIONS,
    groups: GROUPS,
    placeholder: 'Choose countries',
    sheetTitle: 'Countries',
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
    showSelectAll: true,
    selectAllLabel: 'Select all',
    confirmBtnLabel: 'Confirm',
  },
  render: (args) => ({
    props: args,
    template: `<ndwu-form-field
  [size]="size"
>
  <ndwu-floating-label
    label="Countries"
    [required]="required"
  />
  <ndwu-multi-select
    [options]="options"
    [groups]="groups"
    ${argsToTemplate(args, {exclude: ['options', 'groups']})}
  />
</ndwu-form-field>`,
  }),
};

export default meta;

export const Default: Story = {
  decorators: [withControlledArgs('valueChange', (value) => ({value}))],
};

export const States: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  decorators: [withStackLayout],
  render: () => ({
    template: lines([
      `<ndwu-form-field>
  <ndwu-floating-label label="Disabled" />
  <ndwu-multi-select
    ${OPTIONS_BINDING}
    [value]="['de']"
    [disabled]="true"
  />
</ndwu-form-field>`,
      `<ndwu-form-field>
  <ndwu-floating-label label="Readonly" />
  <ndwu-multi-select
    ${OPTIONS_BINDING}
    [value]="['fr']"
    [readonly]="true"
  />
</ndwu-form-field>`,
      `<ndwu-form-field>
  <ndwu-floating-label label="Invalid" />
  <ndwu-multi-select
    ${OPTIONS_BINDING}
    [value]="['jp']"
    [invalid]="true"
  />
</ndwu-form-field>`,
    ]),
  }),
};

export const Groups: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  render: () => ({
    template: `<ndwu-form-field>
  <ndwu-floating-label label="Countries" />
  <ndwu-multi-select
    ${OPTIONS_BINDING}
    ${GROUPS_BINDING}
    [value]="['de']"
  />
</ndwu-form-field>`,
  }),
};
