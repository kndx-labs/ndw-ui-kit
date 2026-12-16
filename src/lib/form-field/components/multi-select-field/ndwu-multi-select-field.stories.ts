import {type NdwuOption} from '@ndw-ui-kit/core';
import {NdwuMultiSelectFieldComponent, NdwuValidators} from '@ndw-ui-kit/core/form-field';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, textArgType} from '@sb/helpers/arg-types';
import {
  DEFAULT_FORM_CONTROL_ARGS,
  FORM_CONTROL_ARGS,
  FormControlArgs,
  formControlArgTypes,
  getStoryFormControl,
  setStoryFormControlState,
  withFormControl,
} from '@sb/helpers/story-form-control';

type MultiSelectFieldStoryArgs = NdwuMultiSelectFieldComponent & FormControlArgs;

type Story = StoryObj<MultiSelectFieldStoryArgs>;

const OPTIONS: readonly NdwuOption[] = [
  {value: 'de', label: 'Germany'},
  {value: 'fr', label: 'France'},
  {value: 'jp', label: 'Japan'},
];
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};
const REQUIRED = NdwuValidators.required('Choose at least one country');
const WRAPPER_CONTROLS = {
  include: ['label', 'placeholder', 'hint', 'ndwuRequired', 'readonly', 'disabled', 'touched'],
};
const meta: Meta<MultiSelectFieldStoryArgs> = {
  title: 'Form Field/Multi Select Field',
  component: NdwuMultiSelectFieldComponent,
  tags: ['autodocs'],
  decorators: [withFormControl],
  parameters: {
    controls: WRAPPER_CONTROLS,
    docs: {
      controls: WRAPPER_CONTROLS,
      description: {
        component: [
          'Multi-selection form field with a floating label, options and validation state.',
          'Bind it with `formControl` or `formControlName`; the control sets the value, disabled state and validity.',
          'The `readonly` input keeps the trigger focusable and blocks opening the options panel.',
        ].join(' '),
      },
      source: {transform: argsSourceTransform},
    },
  },
  argTypes: {
    label: textArgType('Floating label text'),
    placeholder: textArgType('Text shown while no options are selected'),
    hint: textArgType('Helper text under the field; a validation error replaces it'),
    ndwuRequired: booleanArgType(
      'Shows the required mark on the label and sets `aria-required`; add a required validator to the control for validation',
    ),
    readonly: booleanArgType('Blocks opening while keeping the trigger focusable'),
    ...formControlArgTypes,
  },
  args: {
    label: 'Countries',
    placeholder: 'Choose countries',
    hint: 'Select countries to visit',
    ndwuRequired: true,
    readonly: false,
    ...DEFAULT_FORM_CONTROL_ARGS,
  },
  render: (args, {id}) => {
    const {disabled, touched, ...inputArgs} = args;
    const control = getStoryFormControl(id, {value: [] as string[], validators: [REQUIRED]});

    setStoryFormControlState(control, {disabled, touched});

    return {
      props: {...inputArgs, control, countries: OPTIONS},
      template: `<ndwu-multi-select-field [formControl]="control" [options]="countries" ${argsToTemplate(args, {exclude: [...FORM_CONTROL_ARGS, 'options']})} />`,
    };
  },
};

export default meta;

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The control is `new FormControl<string[]>([], [NdwuValidators.required(\'Choose at least one country\')])`.',
      },
    },
  },
};

export const ValidationError: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: 'The control is empty, required and touched, so the error replaces the hint. Selecting a country clears it.',
      },
    },
  },
  render: () => {
    const control = getStoryFormControl('multi-select-field-validation-error', {
      value: [] as string[],
      validators: [REQUIRED],
    });

    setStoryFormControlState(control, {touched: true});

    return {
      props: {control, countries: OPTIONS},
      template: `<ndwu-multi-select-field
  [formControl]="control"
  [options]="countries"
  label="Countries"
  placeholder="Choose countries"
  hint="Select countries to visit"
  ndwuRequired
/>`,
    };
  },
};

export const Disabled: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: 'The field has a selected value and is disabled through the control: `control.disable()`.',
      },
    },
  },
  render: () => {
    const control = getStoryFormControl('multi-select-field-disabled', {value: ['de']});

    setStoryFormControlState(control, {disabled: true});

    return {
      props: {control, countries: OPTIONS},
      template: `<ndwu-multi-select-field
  [formControl]="control"
  [options]="countries"
  label="Countries"
/>`,
    };
  },
};

export const Readonly: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: 'The selected countries remain visible while the trigger stays focusable and the options panel cannot open.',
      },
    },
  },
  render: () => {
    const control = getStoryFormControl('multi-select-field-readonly', {value: ['de', 'fr']});

    return {
      props: {control, countries: OPTIONS},
      template: `<ndwu-multi-select-field
  [formControl]="control"
  [options]="countries"
  label="Countries"
  placeholder="Choose countries"
  hint="Select countries to visit"
  readonly
/>`,
    };
  },
};
