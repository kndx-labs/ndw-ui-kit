import {type NdwuOption} from '@ndw-ui-kit/core';
import {NdwuMultiSelectFieldComponent} from '@ndw-ui-kit/core/form-field';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, textArgType} from '@sb/helpers/arg-types';

type MultiSelectFieldStoryArgs = NdwuMultiSelectFieldComponent;

type Story = StoryObj<MultiSelectFieldStoryArgs>;

const OPTIONS: readonly NdwuOption[] = [
  {value: 'de', label: 'Germany'},
  {value: 'fr', label: 'France'},
  {value: 'jp', label: 'Japan'},
];

const meta: Meta<MultiSelectFieldStoryArgs> = {
  title: 'Form Field/Multi Select Field',
  component: NdwuMultiSelectFieldComponent,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'Multi-selection form control with a floating label and validation state.',
          'Its readonly input keeps the trigger focusable and prevents the options panel from opening.',
          'The surrounding `ndwu-form-field` reflects that state.',
        ].join(' '),
      },
      source: {transform: argsSourceTransform},
    },
  },
  argTypes: {
    label: textArgType('Floating label text'),
    placeholder: textArgType('Text shown while no options are selected'),
    readonly: booleanArgType('Blocks opening while keeping the trigger focusable'),
  },
  args: {
    label: 'Countries',
    placeholder: 'Choose countries',
    options: OPTIONS,
    readonly: false,
  },
  render: (args) => ({
    props: args,
    template: `<ndwu-multi-select-field ${argsToTemplate(args)} />`,
  }),
};

export default meta;

export const Default: Story = {};

export const Readonly: Story = {
  args: {readonly: true},
};
