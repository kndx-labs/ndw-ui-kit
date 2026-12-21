import {
  NDWU_SIZE,
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  NdwuInputDirective,
  NdwuPasswordStrengthIndicatorComponent,
  type NdwuSize,
} from '@ndw-ui-kit/core';
import {Meta, StoryObj, moduleMetadata} from '@storybook/angular';
import {lines} from '@sb/helpers/story-template';
import {NdwuPasswordToggleComponent} from './ndwu-password-toggle.component';

interface PasswordToggleStoryArgs {
  disabled: boolean;
  readonly: boolean;
  size: NdwuSize;
}

type Story = StoryObj<PasswordToggleStoryArgs>;

const SIZES = [NDWU_SIZE.L, NDWU_SIZE.XL, NDWU_SIZE.XXL];

const fieldTemplate = (size: NdwuSize, disabled: boolean, readonly: boolean, inputRef: string): string => `
  <ndwu-form-field size="${size}">
    <ndwu-floating-label label="Password" />
    <input
      ndwuInput
      #${inputRef}
      type="password"
      autocomplete="current-password"
      [disabled]="${disabled}"
      [readonly]="${readonly}"
    />
    <button
      ndwuPasswordToggle
      [for]="${inputRef}"
    ></button>
  </ndwu-form-field>
  <ndwu-password-strength-indicator
    style="margin-top: 8px"
    strength="strong"
  />
`;

const meta: Meta<PasswordToggleStoryArgs> = {
  title: 'Core/Form Field Frame/Password Toggle',
  component: NdwuPasswordToggleComponent,
  tags: ['autodocs'],
  decorators: [moduleMetadata({
    imports: [
      NdwuFloatingLabelComponent,
      NdwuFormFieldComponent,
      NdwuInputDirective,
      NdwuPasswordStrengthIndicatorComponent,
      NdwuPasswordToggleComponent,
    ],
  })],
  render: (args) => ({
    template: fieldTemplate(args.size, args.disabled, args.readonly, 'passwordInput'),
  }),
  args: {
    disabled: false,
    readonly: false,
    size: NDWU_SIZE.L,
  },
  argTypes: {
    disabled: {control: 'boolean'},
    readonly: {control: 'boolean'},
    size: {control: 'select', options: SIZES},
  },
};

export default meta;

export const Default: Story = {};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};

export const Readonly: Story = {
  args: {
    readonly: true,
  },
};

export const Sizes: Story = {
  parameters: {controls: {disable: true}},
  render: () => ({
    template: lines(SIZES.map((size, index) => fieldTemplate(size, false, false, `passwordInput${index}`))),
  }),
};
