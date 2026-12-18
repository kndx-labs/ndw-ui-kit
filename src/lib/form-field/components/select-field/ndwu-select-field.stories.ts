import {NDWU_SIZE, type NdwuOption} from '@ndw-ui-kit/core';
import {NdwuSelectFieldComponent, NdwuValidators} from '@ndw-ui-kit/core/form-field';
import {Meta, StoryObj, argsToTemplate} from '@storybook/angular';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {booleanArgType, textArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {
  DEFAULT_FORM_CONTROL_ARGS,
  FORM_CONTROL_ARGS,
  FormControlArgs,
  formControlArgTypes,
  getStoryFormControl,
  setStoryFormControlState,
  withFormControl,
} from '@sb/helpers/story-form-control';
import {arrayLiteral, indent} from '@sb/helpers/story-literal';
import {lines} from '@sb/helpers/story-template';

type SelectFieldStoryArgs = NdwuSelectFieldComponent & SizeArg & FormControlArgs;

type Story = StoryObj<SelectFieldStoryArgs>;

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL, NDWU_SIZE.XXL];
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};
const REQUIRED = NdwuValidators.required('Choose a country');
const WRAPPER_CONTROLS = {
  include: ['label', 'placeholder', 'hint', 'ndwuRequired', 'readonly', 'disabled', 'touched'],
};

const COUNTRIES: readonly NdwuOption[] = [
  {value: 'de', label: 'Germany'},
  {value: 'fr', label: 'France'},
  {value: 'jp', label: 'Japan'},
];

const COUNTRIES_BINDING = `[options]="${arrayLiteral(COUNTRIES)}"`;

const fieldElement = (attributes: readonly string[]): string => {
  return lines(['<ndwu-select-field', ...attributes.map(indent), '/>']);
};

const meta: Meta<SelectFieldStoryArgs> = {
  title: 'Form Field/Select Field',
  component: NdwuSelectFieldComponent,
  tags: ['autodocs'],
  decorators: [withFormControl],
  parameters: {
    sizes: SIZES,
    controls: WRAPPER_CONTROLS,
    docs: {
      controls: WRAPPER_CONTROLS,
      description: {
        component: [
          '`ndwu-select` with a floating label, a hint and a validation error, for reactive forms.',
          'Bind it with `formControl` or `formControlName`;',
          'the control sets the value, the disabled state and the validity.',
          '`options`, `groups`, `maxVisibleOptions`, `localizeLabels`, `optionAdapter`',
          'and `closeButtonAriaLabel` work as in [Core/Dropdown/Select](?path=/docs/core-dropdown-select--docs);',
          'for a custom option template put `ng-template[ndwuOptionTemplate]` inside `ndwu-select-field`.',
          '`label` is also the Handset sheet title.',
        ].join(' '),
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  argTypes: {
    label: textArgType('Floating label text, passed through the `localize` pipe; also the Handset sheet title'),
    placeholder: textArgType('Placeholder shown while no option is selected'),
    hint: textArgType('Helper text under the field; a validation error replaces it'),
    ndwuRequired: booleanArgType(
      'Shows the required mark on the label and sets `aria-required`; add a required validator to the control for validation',
    ),
    readonly: booleanArgType('Blocks opening while keeping the trigger focusable'),
    ...formControlArgTypes,
  },
  args: {
    label: 'Country',
    placeholder: 'Choose a country',
    hint: 'Used for the regional settings',
    ndwuRequired: true,
    readonly: false,
    ...DEFAULT_FORM_CONTROL_ARGS,
  },
  render: (args, {id}) => {
    const control = getStoryFormControl(id, {value: '', validators: [REQUIRED]});

    setStoryFormControlState(control, args);

    return {
      props: {...args, control},
      template: fieldElement([
        '[formControl]="control"',
        COUNTRIES_BINDING,
        argsToTemplate(args, {exclude: FORM_CONTROL_ARGS}),
      ]),
    };
  },
};

export default meta;

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: 'The control is `new FormControl(\'\', [NdwuValidators.required(\'Choose a country\')])`.',
      },
    },
  },
};

export const ValidationError: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story:
          'The control is empty, required and touched, so the error replaces the hint. Choosing a value clears it.',
      },
    },
  },
  render: () => {
    const control = getStoryFormControl('select-field-validation-error', {value: '', validators: [REQUIRED]});

    setStoryFormControlState(control, {touched: true});

    return {
      props: {control},
      template: fieldElement([
        '[formControl]="control"',
        'label="Country"',
        'hint="Used for the regional settings"',
        'placeholder="Choose a country"',
        'ndwuRequired',
        COUNTRIES_BINDING,
      ]),
    };
  },
};

export const Disabled: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: 'Disable the field through the control: `control.disable()`. The field has no `disabled` input.',
      },
    },
  },
  render: () => {
    const control = getStoryFormControl('select-field-disabled', {value: 'de'});

    setStoryFormControlState(control, {disabled: true});

    return {
      props: {control},
      template: fieldElement(['[formControl]="control"', 'label="Country"', COUNTRIES_BINDING]),
    };
  },
};

export const Readonly: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: 'The selected country stays visible; the trigger stays focusable, but the list does not open.',
      },
    },
  },
  render: () => {
    const control = getStoryFormControl('select-field-readonly', {value: 'de'});

    return {
      props: {control},
      template: fieldElement([
        '[formControl]="control"',
        'label="Country"',
        'hint="Used for the regional settings"',
        'readonly',
        COUNTRIES_BINDING,
      ]),
    };
  },
};
