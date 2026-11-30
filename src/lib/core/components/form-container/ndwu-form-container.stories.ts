import {NDWU_SIZE, NdwuFormContainerComponent} from '@ndw-ui-kit/core';
import {NdwuCheckboxFieldComponent, NdwuInputFieldComponent} from '@ndw-ui-kit/core/form-field';
import {Meta, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {sizeArgType} from '@sb/helpers/arg-types';
import {SizeArg} from '@sb/helpers/story-args';
import {getStoryFormControl, withFormControl} from '@sb/helpers/story-form-control';
import {withStackLayout} from '@sb/helpers/story-layout';
import {lines} from '@sb/helpers/story-template';

type FormContainerStoryArgs = NdwuFormContainerComponent & SizeArg;

type Story = StoryObj<FormContainerStoryArgs>;

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL, NDWU_SIZE.XXL];
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};
const PASSWORD_LABELS = 'showPasswordIconLabel="Show password" hidePasswordIconLabel="Hide password"';

const meta: Meta<FormContainerStoryArgs> = {
  title: 'Core/Form Container',
  component: NdwuFormContainerComponent,
  tags: ['autodocs'],
  decorators: [
    withFormControl,
    moduleMetadata({imports: [NdwuInputFieldComponent, NdwuCheckboxFieldComponent]}),
  ],
  parameters: {
    sizes: SIZES,
    docs: {
      description: {
        component: [
          'Column wrapper for form fields.',
          'It provides `NDWU_SIZE_TOKEN`, so nested fields without their own `size` follow the container size,',
          'and the gap between them grows with it (24, 32 or 40 px for L, XL and XXL).',
        ].join(' '),
      },
      source: {
        transform: argsSourceTransform,
      },
    },
  },
  argTypes: {
    size: sizeArgType(SIZES),
  },
  render: (args, {id}) => {
    const bindings = argsToTemplate(args);

    return {
      props: {
        ...args,
        emailControl: getStoryFormControl(`${id}-email`, {value: ''}),
        passwordControl: getStoryFormControl(`${id}-password`, {value: ''}),
        rememberControl: getStoryFormControl(`${id}-remember`, {value: false}),
      },
      template: `<ndwu-form-container${bindings ? ` ${bindings}` : ''}>
  <ndwu-input-field [formControl]="emailControl" label="Email" placeholder="name@example.com" />
  <ndwu-input-field [formControl]="passwordControl" type="password" label="Password" ${PASSWORD_LABELS} />
  <ndwu-checkbox-field [formControl]="rememberControl" label="Remember me" />
</ndwu-form-container>`,
    };
  },
};

export default meta;

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: [
          'Change `size`: the fields read it from `NDWU_SIZE_TOKEN`, which the container provides.',
          '`inherit` leaves `size` unset, so the container takes the Size toolbar value or the nearest parent',
          'provider, else `XL`.',
        ].join(' '),
      },
    },
  },
};

export const Sizes: Story = {
  parameters: FIXED_STORY_PARAMETERS,
  decorators: [withStackLayout],
  render: () => ({
    props: Object.fromEntries(
      SIZES.flatMap((size) => [
        [`${size.toLowerCase()}EmailControl`, getStoryFormControl(`form-container-sizes-${size}-email`, {value: ''})],
        [
          `${size.toLowerCase()}PasswordControl`,
          getStoryFormControl(`form-container-sizes-${size}-password`, {value: ''}),
        ],
      ]),
    ),
    template: lines(
      SIZES.map((size) => {
        const prefix = size.toLowerCase();

        return `<ndwu-form-container size="${size}">
  <ndwu-input-field [formControl]="${prefix}EmailControl" label="Email, size ${size}" placeholder="name@example.com" />
  <ndwu-input-field [formControl]="${prefix}PasswordControl" type="password" label="Password, size ${size}" ${PASSWORD_LABELS} />
</ndwu-form-container>`;
      }),
    ),
  }),
};

export const FieldSize: Story = {
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      description: {
        story: [
          'A field\'s own `size` wins over the container.',
          'Order: the field `size`, then the nearest `ndwu-form-container`, then a parent `NDWU_SIZE_TOKEN` provider,',
          'else `XL`.',
        ].join(' '),
      },
    },
  },
  render: () => ({
    props: {
      inheritedControl: getStoryFormControl('form-container-field-size-inherited', {value: ''}),
      overriddenControl: getStoryFormControl('form-container-field-size-overridden', {value: ''}),
    },
    template: `<ndwu-form-container size="L">
  <ndwu-input-field [formControl]="inheritedControl" label="Takes L from the container" />
  <ndwu-input-field [formControl]="overriddenControl" size="XL" label="Own size XL" />
</ndwu-form-container>`,
  }),
};
