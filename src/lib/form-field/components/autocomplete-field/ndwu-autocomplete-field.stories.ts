import {
  NDWU_ICON_NAME,
  NDWU_SIZE,
  NdwuAutocompleteOption,
  NdwuIconComponent,
  NdwuIconName,
  NdwuOptionLabelComponent,
  NdwuOptionTemplateDirective,
} from '@ndw-ui-kit/core';
import {NdwuAutocompleteFieldComponent, NdwuValidators} from '@ndw-ui-kit/core/form-field';
import {Meta, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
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

type AutocompleteFieldStoryArgs = NdwuAutocompleteFieldComponent & SizeArg & FormControlArgs;

type Story = StoryObj<AutocompleteFieldStoryArgs>;

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL, NDWU_SIZE.XXL];
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};
const REQUIRED = NdwuValidators.required('Choose a city');
const WRAPPER_CONTROLS = {include: ['label', 'hint', 'ndwuRequired', 'disabled', 'touched']};

const CITIES: readonly NdwuAutocompleteOption[] = ['Amsterdam', 'Berlin', 'Bern', 'Brussels', 'Munich', 'Paris'].map(
  (city) => ({value: city.toLowerCase(), label: city}),
);

const COUNTRIES: readonly (NdwuAutocompleteOption & {icon: NdwuIconName})[] = [
  {value: 'de', label: 'Germany', icon: NDWU_ICON_NAME.ROUTER_S},
  {value: 'fr', label: 'France', icon: NDWU_ICON_NAME.WARNING_S},
  {value: 'it', label: 'Italy', icon: NDWU_ICON_NAME.INFO_S},
  {value: 'nl', label: 'Netherlands', icon: NDWU_ICON_NAME.ROUTER_S},
];

const CITIES_BINDING = `[options]="${arrayLiteral(CITIES)}"`;

const fieldElement = (attributes: readonly string[]): string => {
  return lines(['<ndwu-autocomplete-field', ...attributes.map(indent), '/>']);
};

const COUNTRY_OPTION = lines([
  '<ng-template [ndwuOptionTemplate]="countries" let-option let-raw="raw" let-query="query">',
  '  @if (raw?.icon; as icon) {',
  '    <ndwu-icon [name]="icon" aria-hidden="true" />',
  '  }',
  '  @let text = query ?? \'\';',
  '  @let start = text ? option.label.toLocaleLowerCase().indexOf(text.toLocaleLowerCase()) : -1;',
  '  <ndwu-option-label>',
  '    @if (start >= 0) {',
  '      {{ option.label.slice(0, start) }}<strong>{{ option.label.slice(start, start + text.length) }}</strong>{{ option.label.slice(start + text.length) }}',
  '    } @else {',
  '      {{ option.label }}',
  '    }',
  '  </ndwu-option-label>',
  '</ng-template>',
]);

const meta: Meta<AutocompleteFieldStoryArgs> = {
  title: 'Form Field/Autocomplete Field',
  component: NdwuAutocompleteFieldComponent,
  tags: ['autodocs'],
  decorators: [withFormControl],
  parameters: {
    sizes: SIZES,
    controls: WRAPPER_CONTROLS,
    docs: {
      controls: WRAPPER_CONTROLS,
      description: {
        component: [
          '`ndwu-autocomplete` with a floating label, a hint and a validation error, for reactive forms.',
          'Bind it with `formControl` or `formControlName`;',
          'the control sets the value, the disabled state and the validity.',
          '`options`, `groups`, `filter`, `placeholder`, `ariaLabel`, `readonly`, `localizeLabels`, `maxVisibleOptions`',
          'and the button labels work as in [Core/Dropdown/Autocomplete](?path=/docs/core-dropdown-autocomplete--docs).',
          'The option template and the footer are content templates here:',
          '`ng-template[ndwuOptionTemplate]` (see Option Template) and `ng-template[ndwuAutocompleteFooter]`.',
        ].join(' '),
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  argTypes: {
    label: textArgType('Floating label text, passed through the `localize` pipe; also the Handset sheet title'),
    hint: textArgType('Helper text under the field; a validation error replaces it'),
    ndwuRequired: booleanArgType(
      'Shows the required mark on the label and sets `aria-required`; add a required validator to the control for validation',
    ),
    ...formControlArgTypes,
  },
  args: {
    label: 'City',
    hint: 'Pick a city from the list or type your own',
    ndwuRequired: true,
    ...DEFAULT_FORM_CONTROL_ARGS,
  },
  render: (args, {id}) => {
    const control = getStoryFormControl(id, {value: '', validators: [REQUIRED]});

    setStoryFormControlState(control, args);

    return {
      props: {...args, control},
      template: fieldElement([
        '[formControl]="control"',
        CITIES_BINDING,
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
        story: 'The control is `new FormControl(\'\', [NdwuValidators.required(\'Choose a city\')])`.',
      },
    },
  },
};

export const ValidationError: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: 'The control is empty, required and touched, so the error replaces the hint. Typing a value clears it.',
      },
    },
  },
  render: () => {
    const control = getStoryFormControl('autocomplete-field-validation-error', {value: '', validators: [REQUIRED]});

    setStoryFormControlState(control, {touched: true});

    return {
      props: {control},
      template: fieldElement([
        '[formControl]="control"',
        'label="City"',
        'hint="Pick a city from the list or type your own"',
        'ndwuRequired',
        CITIES_BINDING,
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
    const control = getStoryFormControl('autocomplete-field-disabled', {value: 'Berlin'});

    setStoryFormControlState(control, {disabled: true});

    return {
      props: {control},
      template: fieldElement(['[formControl]="control"', 'label="City"', CITIES_BINDING]),
    };
  },
};

export const OptionTemplate: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'The field reads the option template from its content: `ng-template[ndwuOptionTemplate]`.',
          'Pass it the same array as `options`; it only types the context (`raw` is one of its items).',
          'The context is the one of `optionTemplate` in Core/Dropdown/Autocomplete, `query` included.',
        ].join(' '),
      },
    },
  },
  decorators: [moduleMetadata({imports: [NdwuOptionTemplateDirective, NdwuIconComponent, NdwuOptionLabelComponent]})],
  render: () => ({
    props: {control: getStoryFormControl('autocomplete-field-option-template', {value: ''})},
    template: lines([
      `@let countries = ${arrayLiteral(COUNTRIES)};`,
      '<ndwu-autocomplete-field',
      '  [formControl]="control"',
      '  label="Country"',
      '  placeholder="Search countries"',
      '  [options]="countries"',
      '>',
      indent(COUNTRY_OPTION),
      '</ndwu-autocomplete-field>',
    ]),
  }),
};
