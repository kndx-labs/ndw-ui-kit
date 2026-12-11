import {
  NDWU_SIZE,
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  type NdwuOption,
  type NdwuOptionGroup,
  NdwuSelectComponent,
} from '@ndw-ui-kit/core';
import {Meta, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, outputArgType, sizeArgType, textArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {withControlledArgs} from '@sb/helpers/story-controlled';
import {withStackLayout} from '@sb/helpers/story-layout';
import {lines} from '@sb/helpers/story-template';

type SelectStoryArgs = NdwuSelectComponent & SizeArg;

type Story = StoryObj<SelectStoryArgs>;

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

const meta: Meta<SelectStoryArgs> = {
  title: 'Core/Select',
  component: NdwuSelectComponent,
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [NdwuFloatingLabelComponent, NdwuFormFieldComponent]})],
  parameters: {
    sizes: SIZES,
    docs: {
      description: {
        component:
          'Single selection control without an Angular forms dependency; controlled through `value` and `valueChange`. Put the select in `ndwu-form-field` and set `size` and `readonly` on both the frame and the select.',
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  argTypes: {
    value: textArgType('Selected option value; update it from `valueChange`'),
    id: textArgType('Id of the focusable trigger'),
    name: textArgType('Hidden input name for native form submission'),
    placeholder: textArgType('Placeholder shown while no option is selected'),
    disabled: booleanArgType('Disables the control'),
    readonly: booleanArgType('Blocks opening while keeping the trigger focusable'),
    invalid: booleanArgType('Shows the invalid style'),
    required: booleanArgType('Sets `aria-required` on the trigger'),
    size: sizeArgType(SIZES),
    valueChange: outputArgType('valueChange', 'Emits the selected value on user selection'),
    blurred: outputArgType('blurred', 'Emits when the trigger blurs or the panel closes'),
  },
  args: {
    value: 'de',
    options: OPTIONS,
    groups: GROUPS,
    placeholder: 'Choose a country',
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
  },
  render: (args) => ({
    props: args,
    template: `<ndwu-form-field
  #field
  [size]="size"
  [readonly]="readonly"
>
  <ndwu-floating-label
    label="Country"
    [required]="required"
  />
  <ndwu-select
    ${argsToTemplate(args, {exclude: ['ariaLabelledby']})}
    [ariaLabelledby]="field.labelId()"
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
    props: {options: OPTIONS},
    template: lines([
      `<ndwu-form-field
  #disabledField
>
  <ndwu-floating-label label="Disabled" />
  <ndwu-select
    [options]="options"
    value="de"
    [disabled]="true"
    [ariaLabelledby]="disabledField.labelId()"
  />
</ndwu-form-field>`,
      `<ndwu-form-field
  #readonlyField
  [readonly]="true"
>
  <ndwu-floating-label label="Readonly" />
  <ndwu-select
    [options]="options"
    value="fr"
    [readonly]="true"
    [ariaLabelledby]="readonlyField.labelId()"
  />
</ndwu-form-field>`,
      `<ndwu-form-field
  #invalidField
>
  <ndwu-floating-label label="Invalid" />
  <ndwu-select
    [options]="options"
    value="jp"
    [invalid]="true"
    [ariaLabelledby]="invalidField.labelId()"
  />
</ndwu-form-field>`,
    ]),
  }),
};

export const Groups: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  render: () => ({
    template: `<ndwu-form-field
  #field
>
  <ndwu-floating-label label="Country" />
  <ndwu-select
    [options]="options"
    [groups]="groups"
    value="de"
    [ariaLabelledby]="field.labelId()"
  />
</ndwu-form-field>`,
    props: {options: OPTIONS, groups: GROUPS},
  }),
};
