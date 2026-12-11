import {type NdwuOption} from '@ndw-ui-kit/core';
import {NdwuSelectFieldComponent} from '@ndw-ui-kit/core/form-field';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, textArgType} from '@sb/helpers/arg-types';

type SelectFieldStoryArgs = NdwuSelectFieldComponent;

type Story = StoryObj<SelectFieldStoryArgs>;

const OPTIONS: readonly NdwuOption[] = [
  {value: 'de', label: 'Germany'},
  {value: 'fr', label: 'France'},
  {value: 'jp', label: 'Japan'},
];

const meta: Meta<SelectFieldStoryArgs> = {
  title: 'Form Field/Select Field',
  component: NdwuSelectFieldComponent,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'Single selection form control with a floating label and validation state.',
          'Its readonly input keeps the trigger focusable and prevents the options panel from opening.',
          'The surrounding `ndwu-form-field` reflects that state.',
        ].join(' '),
      },
      source: {transform: argsSourceTransform},
    },
  },
  argTypes: {
    label: textArgType('Floating label text'),
    placeholder: textArgType('Placeholder shown while no option is selected'),
    readonly: booleanArgType('Blocks opening while keeping the trigger focusable'),
  },
  args: {
    label: 'Country',
    placeholder: 'Choose a country',
    options: OPTIONS,
    readonly: false,
  },
  render: (args) => ({
    props: args,
    template: `<ndwu-select-field ${argsToTemplate(args)} />`,
  }),
};

export default meta;

export const Default: Story = {};

export const Readonly: Story = {
  args: {readonly: true},
};
