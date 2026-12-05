import {JsonPipe} from '@angular/common';
import {AbstractControl, ValidationErrors, ValidatorFn} from '@angular/forms';
import {NDWU_SIZE} from '@ndw-ui-kit/core';
import {
  NdwuCheckboxFieldComponent,
  NdwuInputFieldComponent,
  NdwuValidators,
  ndwuWrapValidator,
} from '@ndw-ui-kit/core/form-field';
import {Meta, StoryObj, moduleMetadata} from '@storybook/angular';
import {getStoryFormControl, setStoryFormControlState, withFormControl} from '@sb/helpers/story-form-control';
import {withFormLayout} from '@sb/helpers/story-layout';
import {lines} from '@sb/helpers/story-template';

interface ValidatorField {
  key: string;
  prop: string;
  label: string;
  value: string | boolean;
  validator: ValidatorFn;
  checkbox?: boolean;
}

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL, NDWU_SIZE.XXL];

const noSpaces = (control: AbstractControl): ValidationErrors | null => {
  return /\s/.test(String(control.value ?? '')) ? {noSpaces: true} : null;
};

const VALIDATOR_FIELDS: readonly ValidatorField[] = [
  {
    key: 'required',
    prop: 'required',
    label: 'Name (required)',
    value: '',
    validator: NdwuValidators.required('Enter your name'),
  },
  {
    key: 'required-true',
    prop: 'requiredTrue',
    label: 'I accept the terms (requiredTrue)',
    value: false,
    validator: NdwuValidators.requiredTrue('Accept the terms'),
    checkbox: true,
  },
  {
    key: 'email',
    prop: 'email',
    label: 'Email (email)',
    value: 'invalid@',
    validator: NdwuValidators.email('Enter a valid email'),
  },
  {
    key: 'min',
    prop: 'min',
    label: 'Age (min 18)',
    value: '5',
    validator: NdwuValidators.min(18, 'Enter 18 or more'),
  },
  {
    key: 'max',
    prop: 'max',
    label: 'Age (max 120)',
    value: '150',
    validator: NdwuValidators.max(120, 'Enter 120 or less'),
  },
  {
    key: 'min-length',
    prop: 'minLength',
    label: 'Username (minLength 3)',
    value: 'ab',
    validator: NdwuValidators.minLength(3, 'Enter at least 3 characters'),
  },
  {
    key: 'max-length',
    prop: 'maxLength',
    label: 'Nickname (maxLength 10)',
    value: 'This text is too long',
    validator: NdwuValidators.maxLength(10, 'Enter no more than 10 characters'),
  },
  {
    key: 'pattern',
    prop: 'pattern',
    label: 'PIN (pattern, digits only)',
    value: 'abc',
    validator: NdwuValidators.pattern(/^\d+$/, 'Use digits only'),
  },
  {
    key: 'wrapped',
    prop: 'wrapped',
    label: 'Login (ndwuWrapValidator)',
    value: 'has spaces',
    validator: ndwuWrapValidator(noSpaces, 'Spaces are not allowed'),
  },
];

const VALIDATOR_ROWS = [
  '| Validator | Error name | Default key | Placeholders |',
  '|---|---|---|---|',
  '| `NdwuValidators.required()` | `required` | `ndwu.validation.required` | none |',
  '| `NdwuValidators.requiredTrue()` | `required` | `ndwu.validation.required-true` | none |',
  '| `NdwuValidators.email()` | `email` | `ndwu.validation.email` | none |',
  '| `NdwuValidators.min(min)` | `min` | `ndwu.validation.min` | `min`, `actual` |',
  '| `NdwuValidators.max(max)` | `max` | `ndwu.validation.max` | `max`, `actual` |',
  '| `NdwuValidators.minLength(n)` | `minlength` | `ndwu.validation.min-length` | `requiredLength`, `actualLength` |',
  '| `NdwuValidators.maxLength(n)` | `maxlength` | `ndwu.validation.max-length` | `requiredLength`, `actualLength` |',
  '| `NdwuValidators.pattern(p)` | `pattern` | `ndwu.validation.pattern` | `requiredPattern`, `actualValue` |',
  [
    '| Custom message: last argument of any factory, `NdwuValidators.maxLength(10, \'signup.nick-long\')`',
    '| as above | the given key | as above |',
  ].join(' '),
  '| `ndwuWrapValidator(validator, key)` | the validator\'s | the given key | the validator\'s error fields |',
];

const fieldTemplate = ({prop, label, checkbox}: ValidatorField): string => {
  const field = checkbox
    ? `<ndwu-checkbox-field [formControl]="${prop}Control" label="${label}" />`
    : `<ndwu-input-field [formControl]="${prop}Control" label="${label}" />`;

  return `<section>\n  ${field}\n  <pre>{{ ${prop}Control.errors | json }}</pre>\n</section>`;
};

const meta: Meta = {
  title: 'Form Field/Validators',
  tags: ['autodocs'],
  parameters: {
    sizes: SIZES,
    docs: {
      description: {
        component: [
          [
            '`NdwuValidators` from `@ndw-ui-kit/core/form-field` wrap Angular\'s `Validators`',
            'and add a translation key, `errorLabel`, to each error, so the `-field`s show a message.',
            'Angular still validates, and the error names and fields stay Angular\'s,',
            'so `control.hasError(\'minlength\')` keeps working.',
          ].join(' '),
          '',
          ...VALIDATOR_ROWS,
          '',
          [
            'The default keys are exported as `NDWU_VALIDATION_ERROR_LABEL`.',
            'Add them to the app translations, or the field shows the raw key.',
            'Placeholders are the error fields: `"Enter at least {{requiredLength}} characters"`.',
          ].join(' '),
          '',
          [
            'Don\'t put Angular\'s `required`, `email`, `minlength`, `maxlength` or `pattern` attributes on ndwu fields:',
            'their directives replace the `NdwuValidators` errors.',
            '`ndwuRequired` marks the field as required and doesn\'t validate, so add a validator to the control.',
          ].join(' '),
        ].join('\n'),
      },
    },
  },
};

export default meta;

export const Live: StoryObj = {
  parameters: {
    controls: {disable: true},
    docs: {
      description: {
        story: [
          'One validator per field; each control starts invalid and touched.',
          'The JSON under a field is `control.errors`: Angular\'s error fields plus `errorLabel`.',
          'Each validator gets its own English message (the factory\'s last argument), so the field shows that text instead of the default key.',
          'The checkbox field shows the invalid state but no message.',
          'The last field wraps a custom `noSpaces` validator with `ndwuWrapValidator`.',
          'The `<pre>` lines are part of the demo, not of a real form.',
        ].join(' '),
      },
    },
  },
  decorators: [
    withFormControl,
    moduleMetadata({imports: [JsonPipe, NdwuInputFieldComponent, NdwuCheckboxFieldComponent]}),
    withFormLayout,
  ],
  render: () => ({
    props: Object.fromEntries(
      VALIDATOR_FIELDS.map(({key, prop, value, validator}) => {
        const control = getStoryFormControl(`validators-live-${key}`, {value, validators: [validator]});

        setStoryFormControlState(control, {touched: true});

        return [`${prop}Control`, control];
      }),
    ),
    template: lines(VALIDATOR_FIELDS.map(fieldTemplate)),
  }),
};
